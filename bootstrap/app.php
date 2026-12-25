<?php

use App\Http\Middleware\EnsureHasWorkspace;
use App\Http\Middleware\EnsureModuleAccess;
use App\Http\Middleware\EnsurePlanFeature;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\LogTeamMemberActivity;
use App\Http\Middleware\PublicChatCors;
use App\Http\Middleware\RestoreActiveWorkspace;
use App\Support\ActiveWorkspaceStore;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->trustProxies(at: '*');
        $middleware->prepend(PublicChatCors::class);

        $middleware->encryptCookies(except: [
            ActiveWorkspaceStore::COOKIE,
        ]);

        $middleware->web(append: [
            RestoreActiveWorkspace::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
            LogTeamMemberActivity::class,
        ]);

        $middleware->alias([
            'plan' => EnsurePlanFeature::class,
            'module' => EnsureModuleAccess::class,
            'workspace.setup' => EnsureHasWorkspace::class,
        ]);

        $middleware->validateCsrfTokens(except: [
            'webhooks/stripe',
            'webhooks/razorpay',
            'webhooks/zavu/*',
            'webhooks/meta/whatsapp',
            'webhooks/meta/whatsapp/*',
            'chat',
            'chat/*',
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->respond(function ($response, $exception, Request $request) {
            if ($request->is('chat', 'chat/*')) {
                $response->headers->set('Access-Control-Allow-Origin', '*');
                $response->headers->set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
                $response->headers->set('Access-Control-Allow-Headers', 'Content-Type, Accept');
            }

            return $response;
        });
    })->create();
