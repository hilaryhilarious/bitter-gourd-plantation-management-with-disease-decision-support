<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Traits\ApiResponses;

class APIController extends Controller
{
    use ApiResponses;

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
}