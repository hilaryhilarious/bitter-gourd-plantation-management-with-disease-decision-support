<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;

class APIController extends Controller
{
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

        return in_array(strtolower($relationship), $relationships, true);
    }
}