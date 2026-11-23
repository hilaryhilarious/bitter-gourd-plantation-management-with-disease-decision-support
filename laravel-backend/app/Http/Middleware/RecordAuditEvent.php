<?php

namespace App\Http\Middleware;

use App\Http\Controllers\Api\V1\AuthController;
use Closure;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

class RecordAuditEvent
{
    public function handle(Request $request, Closure $next, string $category = 'changes', ?string $action = null): Response
    {
        $route = $request->route();
        $method = $route?->getActionMethod();
        if ($route?->getControllerClass() === AuthController::class
            && in_array($method, ['refresh', 'logout'], true)) {
            $category = 'sessions';
            $action = $method;
        }

        if ($category === 'changes' && ! in_array($request->method(), ['POST', 'PUT', 'PATCH', 'DELETE'], true)) {
            return $next($request);
        }

        $action ??= $route?->getName() ?? (class_basename($route?->getControllerClass() ?? 'route').'.'.($method ?? 'unknown'));
        $actor = $category === 'changes' || in_array($action, ['logout', 'refresh'], true)
            ? $request->user('api')?->getAuthIdentifier()
            : null;

        $response = $next($request);
        $status = $response->getStatusCode();
        if ($category === 'changes' && (! $response->isSuccessful() || $actor === null)) {
            return $response;
        }

        if ($category === 'sessions' && $response->isSuccessful() && $actor === null) {
            $actor = $request->user('api')?->getAuthIdentifier();
        }

        $ids = [];
        foreach ($route?->parameters() ?? [] as $key => $value) {
            $id = $value instanceof Model ? $value->getKey() : $value;
            if (is_scalar($id) && ctype_digit((string) $id)) {
                $ids[$key] = (string) $id;
            }
        }
        // The API body may contain credentials or private data. Read only the response resource ID.
        if ($category === 'changes' && $status === 201 && $response instanceof \Illuminate\Http\JsonResponse) {
            $id = $response->getData(true)['data']['id'] ?? null;
            if (is_scalar($id) && ctype_digit((string) $id)) {
                $ids['created'] = (string) $id;
            }
        }

        try {
            DB::table('audit_events')->insert([
                'actor_id' => $actor,
                'category' => $category,
                'action' => $action,
                'method' => $request->method(),
                'http_status' => $status,
                'resource_ids' => $ids ? json_encode($ids, JSON_THROW_ON_ERROR) : null,
                'occurred_at' => now(),
            ]);
        } catch (Throwable $failure) {
            // The original request already completed. Surface audit failure to operators.
            report($failure);
        }

        return $response;
    }
}
