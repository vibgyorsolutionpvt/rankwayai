<?php

namespace App\Services\WhatsApp;

class EnquiryScript
{
    /**
     * @param  list<array{label?:string, fields?:list<array{label?:string, ask?:string}>}>|null  $saved
     * @return array<string, array{label:string, fields:list<array{key:string, label:string, ask:string}>}>
     */
    public static function keyed(?array $saved, string $mode): array
    {
        $clean = self::clean($saved);
        $list = $clean !== [] ? $clean : self::defaults($mode);
        $keys = $clean === [] ? self::defaultKeys($mode) : [];
        $out = [];

        foreach ($list as $index => $item) {
            $key = $keys[$index] ?? 'option'.$index;
            $fields = [];
            foreach ($item['fields'] as $fieldIndex => $field) {
                $fieldKey = str($field['label'])->slug('_')->toString();
                if ($fieldKey === '' || collect($fields)->contains('key', $fieldKey)) {
                    $fieldKey = 'q'.$fieldIndex;
                }
                $fields[] = [
                    'key' => $fieldKey,
                    'label' => $field['label'],
                    'ask' => $field['ask'],
                ];
            }
            $out[$key] = [
                'label' => $item['label'],
                'fields' => $fields,
            ];
        }

        return $out;
    }

    /**
     * @param  list<array{label?:string, fields?:mixed}>|null  $saved
     * @return list<array{label:string, fields:list<array{label:string, ask:string}>}>
     */
    public static function clean(?array $saved): array
    {
        $flows = [];
        foreach ($saved ?? [] as $item) {
            if (! is_array($item)) {
                continue;
            }
            $label = trim((string) ($item['label'] ?? ''));
            $fields = [];
            foreach ($item['fields'] ?? [] as $field) {
                if (! is_array($field)) {
                    continue;
                }
                $fieldLabel = trim((string) ($field['label'] ?? ''));
                $ask = trim((string) ($field['ask'] ?? ''));
                if ($fieldLabel === '' || $ask === '') {
                    continue;
                }
                $fields[] = ['label' => $fieldLabel, 'ask' => $ask];
                if (count($fields) === 6) {
                    break;
                }
            }
            if ($label === '' || $fields === []) {
                continue;
            }
            $flows[] = ['label' => $label, 'fields' => $fields];
            if (count($flows) === 8) {
                break;
            }
        }

        return $flows;
    }

    /**
     * @return list<array{label:string, fields:list<array{label:string, ask:string}>}>
     */
    public static function defaults(?string $mode): array
    {
        return match ($mode) {
            'software' => self::software(),
            'travel' => self::travel(),
            default => [],
        };
    }

    /**
     * @param  array<string, array{label:string, fields:list<array{key:string, label:string, ask:string}>}>  $flows
     */
    public static function menu(array $flows, string $title): string
    {
        $lines = [];
        foreach (array_values($flows) as $index => $flow) {
            $lines[] = ($index + 1).'. '.$flow['label'];
        }

        return $title."\n\nNumber reply karein:\n\n".implode("\n", $lines);
    }

    /**
     * @param  array<string, array{label:string}>  $flows
     */
    public static function choice(string $text, array $flows): ?string
    {
        $value = mb_strtolower(trim($text));
        $keys = array_keys($flows);
        if (preg_match('/^\d+$/', $value) === 1) {
            return $keys[((int) $value) - 1] ?? null;
        }

        foreach ($flows as $key => $flow) {
            if (mb_strtolower($flow['label']) === $value) {
                return $key;
            }
        }

        $aliases = [
            'web' => 'website',
            'site' => 'website',
            'website' => 'website',
            'app' => 'app',
            'mobile' => 'app',
            'mobile app' => 'app',
            'software' => 'software',
            'custom' => 'software',
            'custom software' => 'software',
            'package' => 'package',
            'tour' => 'package',
            'tour package' => 'package',
            'transfer' => 'transfer',
            'cab' => 'transfer',
            'taxi' => 'transfer',
            'hotel' => 'hotel',
            'stay' => 'hotel',
            'flight' => 'flight',
            'flights' => 'flight',
            'bus' => 'bus',
        ];
        $alias = $aliases[$value] ?? null;

        return $alias !== null && isset($flows[$alias]) ? $alias : null;
    }

    /**
     * @return list<string>
     */
    private static function defaultKeys(string $mode): array
    {
        return match ($mode) {
            'software' => ['website', 'app', 'software'],
            'travel' => ['package', 'transfer', 'hotel', 'flight', 'bus'],
            default => [],
        };
    }

    /**
     * @return list<array{label:string, fields:list<array{label:string, ask:string}>}>
     */
    private static function software(): array
    {
        return [
            self::option('Website', [
                ['Requirement', 'Website mein kya chahiye?'],
                ['Timeline', 'Kab tak chahiye?'],
                ['Budget', 'Budget kitna hai?'],
            ]),
            self::option('Mobile app', [
                ['Requirement', 'App mein kya chahiye?'],
                ['Timeline', 'Kab tak chahiye?'],
                ['Budget', 'Budget kitna hai?'],
            ]),
            self::option('Custom software', [
                ['Requirement', 'Software mein kya chahiye?'],
                ['Timeline', 'Kab tak chahiye?'],
                ['Budget', 'Budget kitna hai?'],
            ]),
        ];
    }

    /**
     * @return list<array{label:string, fields:list<array{label:string, ask:string}>}>
     */
    private static function travel(): array
    {
        return [
            self::option('Tour package', [
                ['Destination', 'Destination kahan hai?'],
                ['Travel date', 'Travel date kya hai?'],
                ['Travellers', 'Kitne travellers hain?'],
            ]),
            self::option('Transfer', [
                ['Pickup', 'Pickup kahan se hai?'],
                ['Drop', 'Drop kahan hai?'],
                ['When', 'Date aur time kya hai?'],
                ['Passengers', 'Kitne passengers hain?'],
            ]),
            self::option('Hotel', [
                ['City', 'Hotel kis city mein chahiye?'],
                ['Check-in', 'Check-in date?'],
                ['Check-out', 'Check-out date?'],
                ['Guests', 'Kitne guests hain?'],
            ]),
            self::option('Flight', [
                ['From', 'Kis city se flight chahiye?'],
                ['To', 'Kis city tak?'],
                ['Travel date', 'Travel date kya hai?'],
                ['Passengers', 'Kitne passengers hain?'],
            ]),
            self::option('Bus', [
                ['From', 'Bus kis city se?'],
                ['To', 'Kis city tak?'],
                ['Travel date', 'Travel date kya hai?'],
                ['Seats', 'Kitni seats chahiye?'],
            ]),
        ];
    }

    /**
     * @param  list<array{0:string, 1:string}>  $fields
     * @return array{label:string, fields:list<array{label:string, ask:string}>}
     */
    private static function option(string $label, array $fields): array
    {
        return [
            'label' => $label,
            'fields' => array_map(fn (array $field) => [
                'label' => $field[0],
                'ask' => $field[1],
            ], $fields),
        ];
    }
}
