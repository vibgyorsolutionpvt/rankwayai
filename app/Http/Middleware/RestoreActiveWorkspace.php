<?php

namespace App\Http\Middleware;

use App\Support\ActiveWorkspaceStore;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RestoreActiveWorkspace
{
    public function handle(Request $request, Closure $next): Response
    {
        ActiveWorkspaceStore::restoreIntoSession($request);

        return $next($request);
    }
}
