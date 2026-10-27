<?php

namespace App\Http\Filters\V1;

use Carbon\CarbonImmutable;
use Illuminate\Validation\ValidationException;

class PlantationFilter extends QueryFilter
{
    protected array $allowedFilters = [
        'status',
        'plantationName',
        'createdAt',
        'updatedAt',
        'include',
        'sort',
    ];

    protected array $sortable = [
        'id' => 'plantation_id',
        'plantationName' => 'plantation_name',
        'status' => 'status',
        'areaSqm' => 'area_sqm',
        'plantingDate' => 'planting_date',
        'expectedHarvestDate' => 'expected_harvest_date',
        'createdAt' => 'created_at',
        'updatedAt' => 'updated_at',
    ];

    protected function status(string $value): void
    {
        $statuses = array_map('trim', explode(',', $value));

        validator(
            ['status' => $statuses],
            [
                'status' => ['required', 'array'],
                'status.*' => [
                    'required',
                    'string',
                    'in:active,completed,archived',
                ],
            ]
        )->validate();

        $this->builder->whereIn('status', $statuses);
    }

    protected function plantationName(string $value): void
    {
        $this->builder->where(
            'plantation_name',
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

        $allowed = array_values(
            array_intersect($requested, ['caretaker'])
        );

        $this->builder->with($allowed);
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
