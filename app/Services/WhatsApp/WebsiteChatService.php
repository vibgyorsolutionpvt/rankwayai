<?php

namespace App\Services\WhatsApp;

use App\Models\CrmLead;
use App\Models\WhatsappChatbot;
use App\Models\WhatsappConversation;
use App\Models\WhatsappMessage;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

class WebsiteChatService
{
    /**
     * @return array{ok:bool, name:string, enabled:bool, hint:string}
     */
    public function config(WhatsappChatbot $bot): array
    {
        $name = trim((string) $bot->name);

        return [
            'ok' => true,
            'name' => $bot->workspace?->name ?: ($name !== '' ? $name : 'Chat'),
            'phone' => $bot->workspace?->resolvedPhone(),
            'guided' => false,
            'lead' => true,
            'mode' => (string) $bot->mode,
            'labels' => [
                'guided' => 'Details',
                'chat' => 'Chat',
                'custom' => 'Talk to us',
                'greeting' => 'Hi! Share your name, WhatsApp number, and what you need. An agent will contact you on WhatsApp.',
            ],
            'enabled' => true,
            'hint' => '',
        ];
    }

    /**
     * @return array{ok:bool, reply:?string, messages:list<array{id:string, direction:string, body:string}>}
     */
    public function transcript(WhatsappChatbot $bot, string $session): array
    {
        $conversation = $this->find($bot, $session);

        return [
            'ok' => true,
            'reply' => null,
            'choices' => $conversation ? $this->choices($conversation) : [],
            'action' => $conversation ? $this->action($conversation) : null,
            'messages' => $conversation ? $this->present($conversation) : [],
        ];
    }

    /**
     * @return array{ok:bool, reply:?string, messages:list<array{id:string, direction:string, body:string}>}
     */
    public function accept(WhatsappChatbot $bot, string $session, string $text, ?string $name): array
    {
        $text = trim($text);
        $conversation = $this->findOrCreate($bot, $session, $name);
        $optOut = preg_match('/^(?:STOP(?:\s+ALL)?|UNSUBSCRIBE|CANCEL|END|QUIT)[.!?\s]*$/i', $text) === 1;
        $hidden = in_array($text, ['__start__', '__back__'], true);

        if ($optOut) {
            $conversation->update(['opted_out_until' => now()->addMonth()]);
        }

        if (! $hidden) {
            $this->store($conversation, 'inbound', $text, false);
        }

        $reply = null;
        if (! $optOut) {
            $reply = $this->captureLead($bot, $conversation->fresh(), $text);
        }
        $conversation = $conversation->fresh();
        if ($reply !== null) {
            $this->store($conversation, 'outbound', $reply, true);
        }

        return [
            'ok' => true,
            'reply' => $reply,
            'choices' => $this->choices($conversation->fresh()),
            'action' => $this->action($conversation->fresh()),
            'messages' => $this->present($conversation->fresh()),
        ];
    }

    private function captureLead(WhatsappChatbot $bot, WhatsappConversation $conversation, string $text): string
    {
        $flows = EnquiryScript::keyed($bot->flows, (string) $bot->mode);
        $options = array_map(fn (array $flow) => $flow['label'], $flows);
        $state = is_array($conversation->bot_state) ? $conversation->bot_state : [];
        $step = ($state['flow'] ?? null) === 'lead' ? (string) ($state['step'] ?? '') : '';

        if ($step === 'done' && $text !== '__start__') {
            $this->remember($conversation, $state);

            return 'We already have your details. An agent will contact you on WhatsApp.';
        }

        if ($step === '' || $text === '__start__') {
            return $options === []
                ? $this->askName($conversation, [])
                : $this->askOption($conversation, $options);
        }

        if ($step === 'option') {
            $picked = $this->pickedOption($text, $options);
            if ($picked === null) {
                return $this->askOption($conversation, $options);
            }
            $flow = collect($flows)->first(fn (array $flow) => strcasecmp($flow['label'], $picked) === 0);

            return $this->askField($conversation, $picked, $flow['fields'] ?? [], 0, []);
        }

        if ($step === 'field') {
            $answers = is_array($state['answers'] ?? null) ? $state['answers'] : [];
            $index = (int) ($state['index'] ?? 0);
            $fields = is_array($state['fields'] ?? null) ? $state['fields'] : [];
            $current = $fields[$index] ?? null;
            if (is_array($current) && trim($text) !== '') {
                $answers[(string) ($current['label'] ?? 'Note')] = trim($text);
                $index++;
            }

            return $this->askField(
                $conversation,
                (string) ($state['option'] ?? ''),
                $fields,
                $index,
                $answers,
            );
        }

        if ($step === 'name') {
            $name = trim($text);
            if (mb_strlen($name) < 2) {
                return $this->askName($conversation, $state);
            }

            return $this->askPhone($conversation, $name, $state);
        }

        if ($step === 'phone') {
            $digits = preg_replace('/\D+/', '', $text) ?: '';
            if (strlen($digits) < 10 || strlen($digits) > 15) {
                $this->remember($conversation, $state);

                return 'Send a WhatsApp number, like 9889995999.';
            }
            $phone = strlen($digits) === 10 ? '+91'.$digits : '+'.$digits;
            $name = trim((string) ($state['name'] ?? 'Website visitor'));
            $lead = $this->upsertLead($bot, $name, $phone, $this->leadNote($state));
            $conversation->update([
                'crm_lead_id' => $lead->id,
                'contact_name' => $name,
            ]);
            $this->remember($conversation, [
                'flow' => 'lead',
                'step' => 'done',
                'choices' => [],
            ]);

            return 'Saved. Our agent will contact you on WhatsApp at '.$phone.'.';
        }

        return $options === []
            ? $this->askName($conversation, [])
            : $this->askOption($conversation, $options);
    }

    /**
     * @param  list<string>  $options
     */
    private function askOption(WhatsappConversation $conversation, array $options): string
    {
        $this->remember($conversation, [
            'flow' => 'lead',
            'step' => 'option',
            'choices' => $options,
        ]);

        return 'What are you looking for?';
    }

    /**
     * @param  list<array{label?:string, ask?:string}>  $fields
     * @param  array<string, string>  $answers
     */
    private function askField(WhatsappConversation $conversation, string $option, array $fields, int $index, array $answers): string
    {
        $field = $fields[$index] ?? null;
        if (! is_array($field)) {
            return $this->askName($conversation, [
                'option' => $option,
                'fields' => $fields,
                'answers' => $answers,
            ]);
        }

        $this->remember($conversation, [
            'flow' => 'lead',
            'step' => 'field',
            'option' => $option,
            'fields' => $fields,
            'index' => $index,
            'answers' => $answers,
            'choices' => [],
        ]);

        return trim((string) ($field['ask'] ?? 'Tell us a bit more.'));
    }

    /**
     * @param  array<string, mixed>  $state
     */
    private function askName(WhatsappConversation $conversation, array $state): string
    {
        $this->remember($conversation, array_merge($state, [
            'flow' => 'lead',
            'step' => 'name',
            'choices' => [],
        ]));

        return 'What is your name?';
    }

    /**
     * @param  array<string, mixed>  $state
     */
    private function askPhone(WhatsappConversation $conversation, string $name, array $state): string
    {
        $conversation->update(['contact_name' => $name]);
        $this->remember($conversation, array_merge($state, [
            'flow' => 'lead',
            'step' => 'phone',
            'name' => $name,
            'choices' => [],
        ]));

        return 'What is your WhatsApp number?';
    }

    /**
     * @param  list<string>  $options
     */
    private function pickedOption(string $text, array $options): ?string
    {
        $value = mb_strtolower(trim($text));
        if (preg_match('/^\d+$/', $value) === 1) {
            return $options[((int) $value) - 1] ?? null;
        }
        foreach ($options as $option) {
            if (mb_strtolower($option) === $value) {
                return $option;
            }
        }

        return null;
    }

    /**
     * @param  array<string, mixed>  $state
     */
    private function leadNote(array $state): string
    {
        $lines = [];
        $option = trim((string) ($state['option'] ?? ''));
        if ($option !== '') {
            $lines[] = 'Looking for: '.$option;
        }
        foreach ((array) ($state['answers'] ?? []) as $label => $answer) {
            $lines[] = $label.': '.$answer;
        }

        return $lines === [] ? 'Website chat' : implode("\n", $lines);
    }

    /**
     * @return array{looking_for:?string, requirement:?string, timeline:?string, budget:?string}
     */
    private function enquiryFields(string $need): array
    {
        $fields = [
            'looking_for' => null,
            'requirement' => null,
            'timeline' => null,
            'budget' => null,
        ];
        foreach (preg_split('/\r\n|\n/', $need) ?: [] as $line) {
            if (! str_contains($line, ':')) {
                continue;
            }
            [$label, $value] = array_map('trim', explode(':', $line, 2));
            $key = strtolower($label);
            if ($key === 'looking for') {
                $fields['looking_for'] = $value;
            } elseif ($key === 'requirement') {
                $fields['requirement'] = $value;
            } elseif (in_array($key, ['timeline', 'travel date', 'when', 'check-in'], true)) {
                $fields['timeline'] = $value;
            } elseif ($key === 'budget') {
                $fields['budget'] = $value;
            }
        }

        return $fields;
    }

    /**
     * @param  array<string, mixed>  $state
     */
    private function remember(WhatsappConversation $conversation, array $state): void
    {
        $conversation->update(['bot_state' => $state]);
    }

    /**
     * @return array{ok:bool, error?:string}
     */
    public function saveLead(WhatsappChatbot $bot, string $name, string $phone, string $need): array
    {
        $name = trim($name);
        $digits = preg_replace('/\D+/', '', $phone) ?: '';
        if (mb_strlen($name) < 2) {
            return ['ok' => false, 'error' => 'Name is required.'];
        }
        if (strlen($digits) < 10 || strlen($digits) > 15) {
            return ['ok' => false, 'error' => 'Send a WhatsApp number, like 9889995999.'];
        }

        $this->upsertLead($bot, $name, strlen($digits) === 10 ? '+91'.$digits : '+'.$digits, $need);

        return ['ok' => true];
    }

    private function upsertLead(WhatsappChatbot $bot, string $name, string $phone, string $need): CrmLead
    {
        $lead = CrmLead::query()
            ->where('workspace_id', $bot->workspace_id)
            ->where(function ($query) use ($phone) {
                $query->where('phone', $phone)->orWhere('phone', ltrim($phone, '+'));
            })
            ->first();

        $note = 'Website chat: '.$need;
        $fields = $this->enquiryFields($need);
        if ($lead) {
            $existing = trim((string) $lead->notes);
            $lead->update([
                'name' => $name,
                'looking_for' => $fields['looking_for'] ?: $lead->looking_for,
                'requirement' => $fields['requirement'] ?: $lead->requirement,
                'timeline' => $fields['timeline'] ?: $lead->timeline,
                'budget' => $fields['budget'] ?: $lead->budget,
                'notes' => $existing === '' ? $note : $existing."\n".$note,
            ]);

            return $lead->fresh();
        }

        return CrmLead::query()->create([
            'workspace_id' => $bot->workspace_id,
            'name' => $name,
            'phone' => $phone,
            'looking_for' => $fields['looking_for'],
            'requirement' => $fields['requirement'],
            'timeline' => $fields['timeline'],
            'budget' => $fields['budget'],
            'stage' => 'new',
            'source' => 'website',
            'notes' => $note,
        ]);
    }

    private function find(WhatsappChatbot $bot, string $session): ?WhatsappConversation
    {
        return WhatsappConversation::query()
            ->where('workspace_id', $bot->workspace_id)
            ->where('channel', 'web')
            ->where('external_conversation_id', $session)
            ->first();
    }

    private function findOrCreate(WhatsappChatbot $bot, string $session, ?string $name): WhatsappConversation
    {
        $conversation = $this->find($bot, $session);
        if ($conversation) {
            if (filled($name) && blank($conversation->contact_name)) {
                $conversation->update(['contact_name' => $name]);
            }

            return $conversation;
        }

        return WhatsappConversation::query()->create([
            'workspace_id' => $bot->workspace_id,
            'phone' => 'w'.substr(hash('sha256', $bot->workspace_id.'|'.$session), 0, 20),
            'channel' => 'web',
            'contact_name' => filled($name) ? $name : 'Website visitor',
            'external_conversation_id' => $session,
            'status' => 'open',
            'unread_count' => 0,
        ]);
    }

    private function store(WhatsappConversation $conversation, string $direction, string $body, bool $chatbot): void
    {
        $latest = $conversation->messages()->max('created_at');
        $at = now();
        if ($latest && Carbon::parse($latest)->greaterThanOrEqualTo($at)) {
            $at = Carbon::parse($latest)->addSecond();
        }
        $seq = $conversation->messages()->count() + 1;

        $message = new WhatsappMessage([
            'whatsapp_conversation_id' => $conversation->id,
            'direction' => $direction,
            'body' => $body,
            'status' => $direction === 'inbound' ? 'received' : 'sent',
            'meta' => array_filter([
                'channel' => 'web',
                'chatbot' => $chatbot ?: null,
                'seq' => $seq,
            ]),
            'sent_at' => $at,
        ]);
        $message->created_at = $at;
        $message->save();

        $conversation->update([
            'last_message_preview' => Str::limit($body, 140),
            'last_message_at' => now(),
            'unread_count' => $direction === 'inbound'
                ? $conversation->unread_count + 1
                : $conversation->unread_count,
            'status' => 'open',
        ]);
    }

    /**
     * @return list<array{id:string, direction:string, body:string}>
     */
    private function present(WhatsappConversation $conversation): array
    {
        return $conversation->messages()
            ->latest('created_at')
            ->limit(50)
            ->get()
            ->sortBy(fn (WhatsappMessage $message) => (int) ($message->meta['seq'] ?? 0))
            ->values()
            ->map(fn (WhatsappMessage $message) => [
                'id' => $message->id,
                'direction' => $message->direction === 'outbound' ? 'out' : 'in',
                'body' => $message->body,
            ])
            ->all();
    }

    /**
     * @return list<string>
     */
    private function choices(WhatsappConversation $conversation): array
    {
        $state = is_array($conversation->bot_state) ? $conversation->bot_state : [];

        $flow = $state['flow'] ?? null;

        return in_array($flow, ['guide', 'lead'], true) ? array_values($state['choices'] ?? []) : [];
    }

    private function action(WhatsappConversation $conversation): ?string
    {
        $state = is_array($conversation->bot_state) ? $conversation->bot_state : [];

        return ($state['flow'] ?? null) === 'guide' ? ($state['action'] ?? null) : null;
    }
}
