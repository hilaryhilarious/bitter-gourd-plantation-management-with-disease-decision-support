<?php

namespace App\Http\Filters\V1;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

abstract class QueryFilter
{
    protected Builder $builder;

    protected array $allowedFilters = [];

    protected array $sortable = [];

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

    protected function sort(string $value): void
    {
        foreach (explode(',', $value) as $attribute) {
            $attribute = trim($attribute);

            $direction = str_starts_with($attribute, '-')
                ? 'desc'
                : 'asc';

            $name = $direction === 'desc'
                ? substr($attribute, 1)
                : $attribute;

            if (! array_key_exists($name, $this->sortable)) {
                continue;
            }

            $this->builder->orderBy(
                $this->sortable[$name],
                $direction
            );
        }
    }
}