<?php

namespace App\Http\Filters\V1;

use Carbon\CarbonImmutable;
use Illuminate\Validation\ValidationException;

class CaretakerFilter extends QueryFilter
{
    protected array $allowedFilters = [
        'id',
        'name',
        'email',
        'createdAt',
        'updatedAt',
        'include',
        'sort',
    ];

    protected array $sortable = [
        'id' => 'id',
        'name' => 'name',
        'email' => 'email',
        'createdAt' => 'created_at',
        'updatedAt' => 'updated_at',
    ];

    protected function id(string $value): void
    {
        $ids = array_map('trim', explode(',', $value));

        validator(
            ['id' => $ids],
            [
                'id' => ['required', 'array'],
                'id.*' => ['required', 'integer', 'min:1'],
            ]
        )->validate();

        $this->builder->whereIn('id', $ids);
    }

    protected function name(string $value): void
    {
        $this->builder->where(
            'name',
            'like',
            str_replace('*', '%', $value)
        );
    }

    protected function email(string $value): void
    {
        $this->builder->where(
            'email',
            'like',
            str_replace('*', '%', $value)
        );
    }

    protected function createdAt(string $value): void
    {
        $this->filterDate('createdAt', 'created_at', $value);
    }

    protected function updatedAt(string $value): void
    {
        $this->filterDate('updatedAt', 'updated_at', $value);
    }

    protected function include(string $value): void
    {
        $requested = array_map(
            static fn (string $name): string => strtolower(trim($name)),
            explode(',', $value)
        );

        if (in_array('plantations', $requested, true)) {
            $this->builder->with([
                'plantations' => function ($query) {
                    $query->orderByDesc('plantation_id');
                },
            ]);
        }
    }

    protected function filterDate(
        string $parameter,
        string $column,
        string $value
    ): void {
        $dates = array_map('trim', explode(',', $value));

        validator(
            [$parameter => $dates],
            [
                $parameter => ['required', 'array', 'min:1', 'max:2'],
                "{$parameter}.*" => ['required', 'date_format:Y-m-d'],
            ]
        )->validate();

        $start = CarbonImmutable::createFromFormat(
            '!Y-m-d',
            $dates[0]
        );

        $last = CarbonImmutable::createFromFormat(
            '!Y-m-d',
            $dates[count($dates) - 1]
        );

        if ($last->lessThan($start)) {
            throw ValidationException::withMessages([
                $parameter => [
                    'The end date must be on or after the start date.',
                ],
            ]);
        }

        $this->builder
            ->where($column, '>=', $start->toDateTimeString())
            ->where(
                $column,
                '<',
                $last->addDay()->toDateTimeString()
            );
    }
}