<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Carbon;

class AuditEventController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        abort_unless($request->user('api')?->isOwner(), 403);
        $filter = $request->validate(['category' => 'required|in:sessions,changes']);

        $page = DB::table('audit_events')
            ->where('category', $filter['category'])
            ->orderByDesc('id')
            ->paginate(20)
            ->withQueryString();

        $page->through(function ($event) {
            $event->resource_ids = $event->resource_ids === null
                ? null
                : json_decode($event->resource_ids, true);
            $event->occurred_at = Carbon::parse($event->occurred_at)->toIso8601String();
            return $event;
        });

        return response()->json($page)->header('Cache-Control', 'private, no-store');
    }
}
