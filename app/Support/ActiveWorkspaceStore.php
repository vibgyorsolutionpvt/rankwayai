<?php

namespace App\Support;

use App\Services\Workspaces\VisibleWorkspaceService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cookie;

class ActiveWorkspaceStore
{
    public const COOKIE = 'rankway_active_workspace';

    public const SESSION_KEY = 'active_workspace_id';

    public const MINUTES = 60 * 24 * 365;

    public static function remember(Request $request, string $workspaceId): void
    {
        $user = $request->user();
        $workspaceId = PublicId::normalize($workspaceId);

        if (! $user || ! $workspaceId) {
            return;
        }

        $request->session()->put(self::SESSION_KEY, $workspaceId);

        Cookie::queue(cookie(
            self::COOKIE,
            $user->id.'|'.$workspaceId,
            self::MINUTES,
            '/',
            null,
            $request->secure(),
            true,
            false,
            'lax',
        ));
    }

    public static function rememberedId(Request $request): ?string
    {
        $user = $request->user();
        if (! $user) {
            return null;
        }

        $raw = trim((string) $request->cookie(self::COOKIE, ''));
        if ($raw === '' || ! str_contains($raw, '|')) {
            return null;
        }

        [$cookieUserId, $workspaceId] = explode('|', $raw, 2);

        if ((string) $cookieUserId !== (string) $user->id) {
            return null;
        }

        return PublicId::normalize($workspaceId);
    }

    public static function restoreIntoSession(Request $request): void
    {
        $user = $request->user();
        if (! $user) {
            return;
        }

        $visible = app(VisibleWorkspaceService::class)->forUser($user);
        $sessionId = PublicId::normalize($request->session()->get(self::SESSION_KEY));

        if ($sessionId && $visible->firstWhere('id', $sessionId)) {
            self::remember($request, $sessionId);

            return;
        }

        $cookieId = self::rememberedId($request);
        if ($cookieId && $visible->firstWhere('id', $cookieId)) {
            $request->session()->put(self::SESSION_KEY, $cookieId);
        }
    }
}
