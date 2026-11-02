<?php

return [
    'url' => env('AI_SERVICE_URL', 'http://127.0.0.1:8001'),

    'key' => env('AI_SERVICE_KEY'),

    'timeout' => 60,

    'model_path' => base_path('ai/models/BEST_MODEL.keras'),

    'model_version_id' => env('AI_MODEL_VERSION_ID'),
    
    'labels' => [
        'Downey mildew',
        'Fresh leaf',
        'Fusarium wilt',
        'Mosaic virus',
    ],
];