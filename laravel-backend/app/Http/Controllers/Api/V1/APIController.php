<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Traits\ApiResponses;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;

class APIController extends Controller
{
    use ApiResponses, AuthorizesRequests;

    /**
     * Determine if the client requested a relationship.
     */
    protected function include(string $relationship): bool
    {
        $parameter = request()->query('include');

        if (! is_string($parameter) || trim($parameter) === '') {
            return false;
        }

        $relationships = array_map(
            static fn (string $value): string => strtolower(trim($value)),
            explode(',', $parameter)
        );

        return in_array(
            strtolower($relationship),
            $relationships,
            true
        );
    }

    /**
     * Determine whether the authenticated user may perform an action.
     */
    public function isAble(string $ability, mixed $target): bool
    {
        try {
            $this->authorize($ability, $target);

            return true;
        } catch (AuthorizationException $exception) {
            return false;
        }
    }
}