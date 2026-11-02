<?php

namespace App\Http\Middleware;

use App\Models\User;
use App\Traits\ApiResponses;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAccountIsActive
{
    use ApiResponses;

    /**
     * Handle an incoming request.
     *
     * @param Closure(Request): Response $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user('api');

        if (! $user instanceof User || $user->trashed()) {
            return $this->error('Unauthenticated.', 401);
        }

        if ($user->status !== 'active') {
            return $this->error(
                'Your account is inactive.',
                403
            );
        }

        return $next($request);
    }
}