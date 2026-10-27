<?php

namespace App\Http\Filters\V1;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

abstract class QueryFilter
{
    protected Builder $builder;

    protected array $allowedFilters = [];

    public function __construct(protected Request $request)
    {
    }

    public function apply(Builder $builder): Builder
    {
        $this->builder = $builder;

        foreach ($this->request->query() as $name => $value) {
            if (! in_array($name, $this->allowedFilters, true)) {
                continue;
            }

            validator(
                [$name => $value],
                [$name => ['required', 'string', 'max:255']]
            )->validate();

            $this->{$name}(trim($value));
        }

        return $this->builder;
    }
}