<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class HarvestProductivityReportResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'type' => 'harvest-productivity-report',
            'id' => $this['plantationId'],
            'attributes' => [
                'plantationName' => $this['plantationName'],
                'summary' => $this['summary'],
                'batches' => $this['batches'],
                'unassignedHarvests' => $this['unassignedHarvests'],
            ],
        ];
    }
}