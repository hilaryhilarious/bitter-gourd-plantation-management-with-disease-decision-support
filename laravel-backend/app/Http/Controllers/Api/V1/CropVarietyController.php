<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\CropVariety;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * @group Crop Varieties
 *
 * @authenticated
 */
class CropVarietyController extends Controller
{
    /**
     * List crop varieties for plantation selection.
     */
    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user('api');

        abort_unless(
            $user instanceof User
                && ! $user->trashed()
                && $user->status === 'active'
                && ($user->isOwner() || $user->isCaretaker()),
            403
        );

        $varieties = CropVariety::query()
            ->orderBy('variety_name')
            ->orderBy('variety_id')
            ->paginate(100);

        $varieties->through(
            fn (CropVariety $variety): array => [
                'type' => 'cropVariety',
                'id' => (string) $variety->getKey(),

                'attributes' => [
                    'varietyName' => $variety->variety_name,
                    'description' => $variety->description,
                ],
            ]
        );

        return response()->json([
            'data' => $varieties->items(),

            'meta' => [
                'current_page' => $varieties->currentPage(),
                'last_page' => $varieties->lastPage(),
                'per_page' => $varieties->perPage(),
                'total' => $varieties->total(),
            ],
        ]);
    }
}