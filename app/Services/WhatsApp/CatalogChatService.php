<?php

namespace App\Services\WhatsApp;

use App\Models\WhatsappChatbot;
use App\Models\WhatsappConversation;
use App\Services\Ai\AiProviderRouter;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class CatalogChatService
{
    /** @var array<string, string> */
    private array $copy = [];

    public function __construct(private AiProviderRouter $ai) {}

    /**
     * @return array{guided:string, chat:string, custom:string, greeting:string}
     */
    public function labels(WhatsappChatbot $bot): array
    {
        $script = $this->script($bot);

        return [
            'guided' => $script['tab_guided'],
            'chat' => $script['tab_chat'],
            'custom' => $script['custom'],
            'greeting' => $script['greeting_short'],
        ];
    }

    public function answer(WhatsappChatbot $bot, string $text): ?string
    {
        $base = rtrim(trim((string) $bot->catalog_base_url), '/');
        if ($base === '' || ! $this->isListRequest($text)) {
            return null;
        }

        $this->copy = $this->script($bot);
        $subject = $this->subject($text);
        if ($subject === '') {
            return $this->copy['list_prompt'];
        }

        try {
            $request = Http::timeout(8)
                ->acceptJson()
                ->withHeaders(array_filter([
                    'Authorization' => filled($bot->catalog_api_key) ? 'Bearer '.$bot->catalog_api_key : null,
                    'X-Api-Key' => filled($bot->catalog_api_key) ? (string) $bot->catalog_api_key : null,
                ]));
            $response = $request->get($this->endpoint($base), $this->searchQuery($subject));
        } catch (Throwable $e) {
            Log::channel('whatsapp')->warning('whatsapp.catalog.failed', [
                'workspace_id' => $bot->workspace_id,
                'error' => $e->getMessage(),
            ]);

            return $this->copy['load_error'];
        }

        if (! $response->successful()) {
            Log::channel('whatsapp')->warning('whatsapp.catalog.http', [
                'workspace_id' => $bot->workspace_id,
                'status' => $response->status(),
            ]);

            return $this->copy['load_error'];
        }

        $rows = $this->rows($response->json());
        $plain = $this->plain($subject, $rows);

        return $this->refine($plain, $rows) ?? $plain;
    }

    private function endpoint(string $base): string
    {
        $lower = strtolower($base);
        foreach (['/tours', '/catalog', '/products', '/items'] as $suffix) {
            if (str_ends_with($lower, $suffix)) {
                return $base;
            }
        }

        return $base.'/'.$this->copy['path'];
    }

    /**
     * Guided planner for any business. Questions stay fixed for that domain. Choices and results come from the catalog API.
     *
     * @return array{text:string, choices:list<string>, action:?string}|null
     */
    public function guide(WhatsappChatbot $bot, WhatsappConversation $conversation, string $text): ?array
    {
        if (trim((string) $bot->catalog_base_url) === '') {
            return null;
        }

        $this->copy = $this->script($bot);

        $state = is_array($conversation->bot_state) ? $conversation->bot_state : [];
        $inGuide = ($state['flow'] ?? null) === 'guide';
        $text = trim($text);

        if ($text === '__start__') {
            return $this->askTourType($bot, $conversation);
        }
        if ($text === '__back__' && $inGuide) {
            return $this->rewindGuide($bot, $conversation, $state);
        }
        if (($text === '__custom__' || strcasecmp($text, 'custom') === 0) && $inGuide) {
            return $this->askWhen($conversation, $state);
        }
        if ($this->isGuideStart($text) && ! $inGuide) {
            return $this->askTourType($bot, $conversation);
        }
        if (! $inGuide) {
            return null;
        }

        return match ($state['step'] ?? '') {
            'type' => $this->pickTourType($bot, $conversation, $state, $text),
            'destination' => $this->pickDestination($bot, $conversation, $state, $text),
            'date' => $this->askTravellers($conversation, $state, $text),
            'travellers' => $this->finishCustom($conversation, $state, $text),
            default => $this->askTourType($bot, $conversation),
        };
    }

    private function isListRequest(string $text): bool
    {
        return preg_match('/\b(list|dikhao|batao|available|show)\b/iu', $text) === 1;
    }

    private function isGuideStart(string $text): bool
    {
        return preg_match('/^(?:__start__|hi|hello|hey|start|menu|namaste)$/iu', trim($text)) === 1;
    }

    private function city(string $text): string
    {
        $local = '';
        if (preg_match('/\b([\p{L}][\p{L}\s]{1,40}?)\s+(?:tours?|packages?)\b/iu', $text, $match)) {
            $local = trim((string) preg_replace('/\b(ki|ke|ka|the|a|an|me|mein|for|of)\b/iu', ' ', $match[1]));
            $local = trim((string) preg_replace('/\s+/u', ' ', $local));
        }

        $refined = $this->refineCity($text);
        if ($refined !== '' && preg_match('/(?<![\p{L}\p{N}])'.preg_quote($refined, '/').'(?![\p{L}\p{N}])/iu', $text)) {
            return $refined;
        }

        return $local;
    }

    private function refineCity(string $text): string
    {
        if (! $this->ai->anyConfigured()) {
            return '';
        }

        $result = $this->ai->complete(
            'Return ONLY JSON {"city":""}. Extract the destination city from the customer message. If there is no city, use an empty string. Do not invent a city.',
            $text,
            80,
        );
        if (! $result->ok) {
            return '';
        }

        if (! preg_match('/\{.*\}/s', $result->text, $match)) {
            return '';
        }

        $decoded = json_decode($match[0], true);
        $city = is_array($decoded) ? trim((string) ($decoded['city'] ?? '')) : '';

        return $city;
    }

    /**
     * @return list<array{name:string, price:string, url:string, nights:string, type:string, destination:string}>
     */
    private function rows(mixed $payload, int $limit = 5): array
    {
        $list = [];
        if (is_array($payload)) {
            $list = $payload['data'] ?? $payload['tours'] ?? $payload;
        }
        if (! is_array($list) || array_is_list($list) === false) {
            return [];
        }

        $rows = [];
        foreach ($list as $row) {
            if (! is_array($row)) {
                continue;
            }
            $name = trim((string) ($row['name'] ?? $row['title'] ?? ''));
            if ($name === '') {
                continue;
            }
            $price = trim((string) ($row['price'] ?? $row['amount'] ?? ''));
            $rows[] = [
                'name' => $name,
                'price' => $price,
                'url' => trim((string) ($row['url'] ?? $row['link'] ?? '')),
                'nights' => trim((string) ($row['nights'] ?? $row['duration'] ?? '')),
                'type' => trim((string) ($row['type'] ?? $row['category'] ?? '')),
                'destination' => trim((string) ($row['destination'] ?? $row['city'] ?? $row['group'] ?? '')),
            ];
            if (count($rows) === $limit) {
                break;
            }
        }

        return $rows;
    }

    /**
     * @param  list<array{name:string, price:string, url:string, nights:string}>  $rows
     */
    private function plain(string $city, array $rows): string
    {
        if ($rows === []) {
            return sprintf($this->copy['list_empty'], $city);
        }

        $lines = [sprintf($this->copy['list_heading'], ucfirst($city))];
        foreach ($rows as $index => $row) {
            $line = ($index + 1).'. '.$row['name'];
            if ($row['nights'] !== '') {
                $line .= ' — '.$row['nights'];
            }
            if ($row['price'] !== '') {
                $line .= ' — '.$row['price'];
            }
            $lines[] = $line;
            if ($row['url'] !== '') {
                $lines[] = $row['url'];
            }
        }

        return implode("\n", $lines);
    }

    /**
     * @param  list<array{name:string, price:string, url:string, nights:string}>  $rows
     */
    private function refine(string $plain, array $rows): ?string
    {
        if ($rows === [] || ! $this->ai->anyConfigured()) {
            return null;
        }

        $result = $this->ai->complete(
            'Rewrite this catalog list as a short WhatsApp reply. Use only the names, prices, details, and links already in the list. Do not add items, prices, or links. Keep every item that is listed.',
            $plain,
            400,
        );
        if (! $result->ok) {
            return null;
        }

        $text = trim($result->text);
        if ($text === '' || ! str_contains(mb_strtolower($text), mb_strtolower($rows[0]['name']))) {
            return null;
        }

        preg_match_all('/\d[\d,]{2,}/', $text, $numbers);
        $source = mb_strtolower($plain);
        foreach ($numbers[0] as $number) {
            if (! str_contains($source, mb_strtolower($number))) {
                return null;
            }
        }

        return $text;
    }

    /**
     * @param  array<string, mixed>  $state
     * @return array{text:string, choices:list<string>, action:?string}
     */
    private function rewindGuide(WhatsappChatbot $bot, WhatsappConversation $conversation, array $state): array
    {
        return match ($state['step'] ?? '') {
            'travellers' => $this->askWhen($conversation, $state),
            'date', 'empty' => $this->askPlaces($bot, $conversation, $state['type'] ?? null),
            'destination' => $this->askTourType($bot, $conversation),
            default => $this->askTourType($bot, $conversation),
        };
    }

    /**
     * @return array{text:string, choices:list<string>, action:?string}
     */
    private function askTourType(WhatsappChatbot $bot, WhatsappConversation $conversation): array
    {
        $rows = $this->load($bot, []);
        if ($rows === null) {
            return $this->remember($conversation, [], null, $this->copy['load_error']);
        }

        $types = $this->unique($rows, 'type');
        if ($types === []) {
            return $this->askPlaces($bot, $conversation, null, $rows);
        }

        return $this->remember(
            $conversation,
            ['flow' => 'guide', 'step' => 'type', 'choices' => $types],
            null,
            $this->copy['greeting'],
        );
    }

    /**
     * @param  array<string, mixed>  $state
     * @return array{text:string, choices:list<string>, action:?string}
     */
    private function pickTourType(WhatsappChatbot $bot, WhatsappConversation $conversation, array $state, string $text): array
    {
        $choice = $this->choice($text, $state['choices'] ?? []);
        if ($choice === null) {
            return $this->remember($conversation, $state, null, $this->copy['ask_type']);
        }

        return $this->askPlaces($bot, $conversation, $choice);
    }

    /**
     * @param  list<array{name:string, price:string, url:string, nights:string, type:string, destination:string}>|null  $rows
     * @return array{text:string, choices:list<string>, action:?string}
     */
    private function askPlaces(WhatsappChatbot $bot, WhatsappConversation $conversation, ?string $type, ?array $rows = null): array
    {
        $rows ??= $this->load($bot, $type ? ['type' => $type, 'category' => $type] : []);
        if ($rows === null) {
            return $this->remember($conversation, [], null, $this->copy['load_error']);
        }

        $places = $this->unique($this->narrow($rows, $type, null), 'destination');
        if ($places === []) {
            return $this->noPackage($conversation, $type, null);
        }

        return $this->remember(
            $conversation,
            ['flow' => 'guide', 'step' => 'destination', 'type' => $type, 'choices' => $places],
            null,
            $this->copy['ask_group'],
        );
    }

    /**
     * @param  array<string, mixed>  $state
     * @return array{text:string, choices:list<string>, action:?string}
     */
    private function pickDestination(WhatsappChatbot $bot, WhatsappConversation $conversation, array $state, string $text): array
    {
        $choice = $this->choice($text, $state['choices'] ?? []);
        if ($choice === null) {
            return $this->remember($conversation, $state, null, $this->copy['ask_group']);
        }

        $type = isset($state['type']) ? (string) $state['type'] : null;
        $rows = $this->load($bot, array_filter([
            'type' => $type,
            'category' => $type,
            'destination' => $choice,
            'city' => $choice,
            'group' => $choice,
        ]));
        if ($rows === null) {
            return $this->remember($conversation, [], null, $this->copy['load_error']);
        }

        $packages = $this->narrow($rows, $type, $choice);
        if ($packages === []) {
            return $this->noPackage($conversation, $type, $choice);
        }

        return $this->remember(
            $conversation,
            ['flow' => 'guide', 'step' => 'done', 'type' => $type, 'destination' => $choice, 'choices' => []],
            null,
            $this->plain($choice, array_slice($packages, 0, 5)),
        );
    }

    /**
     * @return array{text:string, choices:list<string>, action:?string}
     */
    private function noPackage(WhatsappConversation $conversation, ?string $type, ?string $destination): array
    {
        return $this->remember(
            $conversation,
            ['flow' => 'guide', 'step' => 'empty', 'type' => $type, 'destination' => $destination, 'choices' => []],
            'custom',
            $this->copy['empty'],
        );
    }

    /**
     * @param  array<string, mixed>  $state
     * @return array{text:string, choices:list<string>, action:?string}
     */
    private function askWhen(WhatsappConversation $conversation, array $state): array
    {
        return $this->remember(
            $conversation,
            ['flow' => 'guide', 'step' => 'date', 'type' => $state['type'] ?? null, 'destination' => $state['destination'] ?? null, 'choices' => []],
            null,
            $this->copy['when'],
        );
    }

    /**
     * @param  array<string, mixed>  $state
     * @return array{text:string, choices:list<string>, action:?string}
     */
    private function askTravellers(WhatsappConversation $conversation, array $state, string $text): array
    {
        if ($text === '') {
            return $this->remember($conversation, $state, null, $this->copy['when']);
        }

        return $this->remember(
            $conversation,
            [
                'flow' => 'guide',
                'step' => 'travellers',
                'type' => $state['type'] ?? null,
                'destination' => $state['destination'] ?? null,
                'date' => $text,
                'choices' => [],
            ],
            null,
            $this->copy['who'],
        );
    }

    /**
     * @param  array<string, mixed>  $state
     * @return array{text:string, choices:list<string>, action:?string}
     */
    private function finishCustom(WhatsappConversation $conversation, array $state, string $text): array
    {
        $conversation->update(['bot_state' => null]);

        $lines = ['Enquiry note ho gayi.'];
        if (filled($state['type'] ?? null)) {
            $lines[] = $this->copy['type_label'].': '.$state['type'];
        }
        if (filled($state['destination'] ?? null)) {
            $lines[] = $this->copy['group_label'].': '.$state['destination'];
        }
        if (filled($state['date'] ?? null)) {
            $lines[] = $this->copy['when_label'].': '.$state['date'];
        }
        $lines[] = $this->copy['who_label'].': '.$text;
        $lines[] = '';
        $lines[] = $this->copy['done'];

        return ['text' => implode("\n", $lines), 'choices' => [], 'action' => null];
    }

    /**
     * @param  array<string, mixed>  $state
     * @return array{text:string, choices:list<string>, action:?string}
     */
    private function remember(WhatsappConversation $conversation, array $state, ?string $action, string $text): array
    {
        $choices = array_values($state['choices'] ?? []);
        $conversation->update([
            'bot_state' => $state === [] ? null : array_merge($state, [
                'flow' => 'guide',
                'choices' => $choices,
                'action' => $action,
            ]),
        ]);

        return ['text' => $text, 'choices' => $choices, 'action' => $action];
    }

    /**
     * @param  array<string, mixed>  $query
     * @return list<array{name:string, price:string, url:string, nights:string, type:string, destination:string}>|null
     */
    private function load(WhatsappChatbot $bot, array $query): ?array
    {
        $base = rtrim(trim((string) $bot->catalog_base_url), '/');

        try {
            $response = Http::timeout(8)
                ->acceptJson()
                ->withHeaders(array_filter([
                    'Authorization' => filled($bot->catalog_api_key) ? 'Bearer '.$bot->catalog_api_key : null,
                    'X-Api-Key' => filled($bot->catalog_api_key) ? (string) $bot->catalog_api_key : null,
                ]))
                ->get($this->endpoint($base), $query);
        } catch (Throwable) {
            return null;
        }

        if (! $response->successful()) {
            return null;
        }

        return $this->rows($response->json(), 80);
    }

    /**
     * @param  list<array{name:string, price:string, url:string, nights:string, type:string, destination:string}>  $rows
     * @return list<array{name:string, price:string, url:string, nights:string, type:string, destination:string}>
     */
    private function narrow(array $rows, ?string $type, ?string $destination): array
    {
        return array_values(array_filter($rows, function (array $row) use ($type, $destination) {
            if ($type !== null && $type !== '' && $row['type'] !== '' && strcasecmp($row['type'], $type) !== 0) {
                return false;
            }
            if ($destination !== null && $destination !== '' && $row['destination'] !== '' && strcasecmp($row['destination'], $destination) !== 0) {
                return false;
            }

            return true;
        }));
    }

    /**
     * @param  list<array{name:string, price:string, url:string, nights:string, type:string, destination:string}>  $rows
     * @return list<string>
     */
    private function unique(array $rows, string $field): array
    {
        $seen = [];
        $values = [];
        foreach ($rows as $row) {
            $value = trim((string) ($row[$field] ?? ''));
            $key = mb_strtolower($value);
            if ($value === '' || isset($seen[$key])) {
                continue;
            }
            $seen[$key] = true;
            $values[] = $value;
            if (count($values) === 8) {
                break;
            }
        }

        return $values;
    }

    /**
     * @param  list<string>  $choices
     */
    private function choice(string $text, array $choices): ?string
    {
        if (preg_match('/^\d+$/', $text)) {
            return $choices[((int) $text) - 1] ?? null;
        }

        foreach ($choices as $choice) {
            if (strcasecmp($choice, trim($text)) === 0) {
                return $choice;
            }
        }

        return null;
    }

    private function subject(string $text): string
    {
        if ($this->copy['path'] === 'tours') {
            return $this->city($text);
        }

        $clean = trim((string) preg_replace('/\b(list|dikhao|batao|available|show|ki|ke|ka|the|a|an|me|mein|for|of|please|mujhe|chahiye|hai|hain)\b/iu', ' ', $text));

        return trim((string) preg_replace('/\s+/u', ' ', $clean));
    }

    /**
     * @return array<string, string>
     */
    private function searchQuery(string $subject): array
    {
        return $this->copy['path'] === 'tours'
            ? ['city' => $subject]
            : ['q' => $subject];
    }

    /**
     * @return array<string, string>
     */
    private function script(WhatsappChatbot $bot): array
    {
        return match ($bot->mode) {
            'travel' => [
                'path' => 'tours',
                'greeting_short' => 'Namaste! I will help you shape your trip in under a minute.',
                'greeting' => "Namaste! I will help you shape your trip in under a minute.\n\nWhat kind of tour are you planning?",
                'ask_type' => 'What kind of tour are you planning?',
                'ask_group' => 'Lovely choice. Which destination would you like to explore?',
                'empty' => 'No ready package here yet, but our agents can design one just for you.',
                'custom' => 'Plan a custom trip',
                'when' => 'When do you want to travel?',
                'who' => 'How many travellers?',
                'who_label' => 'Travellers',
                'when_label' => 'Travel date',
                'type_label' => 'Tour',
                'group_label' => 'Destination',
                'list_heading' => '%s tours:',
                'list_empty' => '%s ke liye koi tour nahi mila.',
                'list_prompt' => 'Kis city ke tours chahiye? Jaise: Delhi tour ki list.',
                'load_error' => 'Tour list abhi load nahi ho payi. Enquiry ke liye Hi likhein.',
                'done' => 'An agent will design this trip.',
                'tab_guided' => 'Guided trip planner',
                'tab_chat' => 'AI travel chat',
            ],
            'software' => [
                'path' => 'catalog',
                'greeting_short' => 'Hi! I will help you pick a service in under a minute.',
                'greeting' => "Hi! I will help you pick a service in under a minute.\n\nWhat kind of service are you looking for?",
                'ask_type' => 'What kind of service are you looking for?',
                'ask_group' => 'Which option would you like?',
                'empty' => 'Nothing ready here yet, but our team can build one for you.',
                'custom' => 'Plan a custom project',
                'when' => 'When do you need this?',
                'who' => 'What should we know about the project?',
                'who_label' => 'Details',
                'when_label' => 'Needed by',
                'type_label' => 'Service',
                'group_label' => 'Option',
                'list_heading' => '%s:',
                'list_empty' => '%s ke liye koi service nahi mili.',
                'list_prompt' => 'Kaunsi service chahiye? Jaise: web design ki list.',
                'load_error' => 'List abhi load nahi ho payi. Enquiry ke liye Hi likhein.',
                'done' => 'A teammate will follow up on this project.',
                'tab_guided' => 'Guided planner',
                'tab_chat' => 'Chat',
            ],
            default => [
                'path' => 'catalog',
                'greeting_short' => 'Hi! I will help you find the right option in under a minute.',
                'greeting' => "Hi! I will help you find the right option in under a minute.\n\nWhat are you looking for?",
                'ask_type' => 'What are you looking for?',
                'ask_group' => 'Which option would you like?',
                'empty' => 'Nothing ready here yet, but our team can put one together for you.',
                'custom' => 'Talk to us',
                'when' => 'When do you need this?',
                'who' => 'Anything else we should know?',
                'who_label' => 'Details',
                'when_label' => 'Needed by',
                'type_label' => 'Category',
                'group_label' => 'Option',
                'list_heading' => '%s:',
                'list_empty' => '%s ke liye kuchh nahi mila.',
                'list_prompt' => 'Kya chahiye? Jaise: gold ring ki list.',
                'load_error' => 'List abhi load nahi ho payi. Enquiry ke liye Hi likhein.',
                'done' => 'A teammate will follow up.',
                'tab_guided' => 'Guided planner',
                'tab_chat' => 'Chat',
            ],
        };
    }
}
