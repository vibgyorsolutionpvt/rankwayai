<?php

namespace App\Services\WhatsApp;

use App\Models\WhatsappConversation;

class WhatsAppSoftwareEnquiry
{
    /**
     * @param  list<array{label?:string, fields?:list<array{label?:string, ask?:string}>}>|null  $flows
     */
    public function reply(WhatsappConversation $conversation, string $text, ?string $name = null, ?array $flows = null): ?string
    {
        $flows = EnquiryScript::keyed($flows, 'software');
        $text = trim($text);
        $state = is_array($conversation->bot_state) ? $conversation->bot_state : [];
        $collecting = ($state['flow'] ?? null) === 'software' && ($state['step'] ?? null) === 'collect';
        $menuOpen = ($state['flow'] ?? null) === 'software' && ($state['step'] ?? null) === 'menu';
        $called = $this->isCalled($text, $name);

        if ($called || ! $collecting) {
            if (! $called && ! $menuOpen) {
                return null;
            }

            $service = EnquiryScript::choice($text, $flows);
            if ($service === null) {
                if (! $called) {
                    return null;
                }

                $conversation->update(['bot_state' => ['flow' => 'software', 'step' => 'menu']]);

                return $this->menu($flows);
            }

            $conversation->update([
                'bot_state' => [
                    'flow' => 'software',
                    'step' => 'collect',
                    'service' => $service,
                    'index' => 0,
                    'answers' => [],
                ],
            ]);

            return $flows[$service]['label']." enquiry.\n\n".$flows[$service]['fields'][0]['ask'];
        }

        $service = (string) ($state['service'] ?? '');
        $flow = $flows[$service] ?? null;
        if ($flow === null) {
            $conversation->update(['bot_state' => ['flow' => 'software', 'step' => 'menu']]);

            return $this->menu($flows);
        }

        $index = (int) ($state['index'] ?? 0);
        $field = $flow['fields'][$index] ?? null;
        $answers = is_array($state['answers'] ?? null) ? $state['answers'] : [];
        if ($field !== null && $text !== '') {
            $answers[$field['key']] = $text;
            $index++;
        }

        $next = $flow['fields'][$index] ?? null;
        if ($next !== null) {
            $conversation->update([
                'bot_state' => [
                    'flow' => 'software',
                    'step' => 'collect',
                    'service' => $service,
                    'index' => $index,
                    'answers' => $answers,
                ],
            ]);

            return $next['ask'];
        }

        $conversation->update(['bot_state' => null]);

        $lines = [$flow['label']];
        foreach ($flow['fields'] as $field) {
            $lines[] = $field['label'].': '.($answers[$field['key']] ?? '');
        }

        $again = trim((string) $name) !== '' ? trim((string) $name) : 'Hi';

        return "Enquiry note ho gayi.\n\n".implode("\n", $lines)."\n\nTeam is number par call karegi. Nayi enquiry ke liye {$again} likhein.";
    }

    /**
     * @param  array<string, array{label:string, fields:list<array{key:string, label:string, ask:string}>}>  $flows
     */
    public function menu(array $flows = []): string
    {
        if ($flows === []) {
            $flows = EnquiryScript::keyed(null, 'software');
        }

        return EnquiryScript::menu($flows, 'Software enquiry.');
    }

    private function isCalled(string $text, ?string $name): bool
    {
        $name = trim((string) $name);
        if ($name === '') {
            return preg_match('/^(?:hi|hello|hey|menu|start|restart|namaste|enquiry|enquirys?)$/iu', $text) === 1;
        }

        return preg_match('/(?<![\p{L}\p{N}])'.preg_quote($name, '/').'(?![\p{L}\p{N}])/iu', $text) === 1;
    }
}
