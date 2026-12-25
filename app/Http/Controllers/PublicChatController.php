<?php

namespace App\Http\Controllers;

use App\Models\WhatsappChatbot;
use App\Services\WhatsApp\WebsiteChatService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicChatController extends Controller
{
    public function show(string $key, WebsiteChatService $chat): JsonResponse
    {
        $bot = $this->bot($key);
        if (! $bot) {
            return response()->json(['ok' => false, 'error' => 'This chat is turned off.'], 404);
        }

        return response()->json($chat->config($bot));
    }

    public function messages(Request $request, string $key, WebsiteChatService $chat): JsonResponse
    {
        $bot = $this->bot($key);
        if (! $bot) {
            return response()->json(['ok' => false, 'error' => 'This chat is turned off.'], 404);
        }

        $data = $request->validate([
            'session' => ['required', 'regex:/^[A-Za-z0-9_-]{16,64}$/'],
        ]);

        return response()->json($chat->transcript($bot, $data['session']));
    }

    public function store(Request $request, string $key, WebsiteChatService $chat): JsonResponse
    {
        $bot = $this->bot($key);
        if (! $bot) {
            return response()->json(['ok' => false, 'error' => 'This chat is turned off.'], 404);
        }

        $data = $request->validate([
            'session' => ['required', 'regex:/^[A-Za-z0-9_-]{16,64}$/'],
            'message' => ['required', 'string', 'max:1000'],
            'name' => ['nullable', 'string', 'max:80'],
        ]);

        return response()->json($chat->accept(
            $bot,
            $data['session'],
            $data['message'],
            filled($data['name'] ?? null) ? trim((string) $data['name']) : null,
        ));
    }

    public function lead(Request $request, string $key, WebsiteChatService $chat): JsonResponse
    {
        $bot = $this->bot($key);
        if (! $bot) {
            return response()->json(['ok' => false, 'error' => 'This chat is turned off.'], 404);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'phone' => ['required', 'string', 'max:20'],
            'note' => ['nullable', 'string', 'max:2000'],
        ]);

        return response()->json($chat->saveLead($bot, $data['name'], $data['phone'], trim((string) ($data['note'] ?? ''))));
    }

    private function bot(string $key): ?WhatsappChatbot
    {
        return WhatsappChatbot::query()
            ->with('workspace')
            ->where('public_key', $key)
            ->where('enabled', true)
            ->first();
    }
}
