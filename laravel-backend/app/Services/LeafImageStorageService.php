<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use RuntimeException;

class LeafImageStorageService
{
    /**
     * Store a validated leaf image using a generated filename.
     */
    public function store(UploadedFile $image): string
    {
        Validator::make(
            ['image' => $image],
            [
                'image' => [
                    'required',
                    'file',
                    'image',
                    'mimes:jpg,jpeg,png,webp',
                    'max:10240',
                ],
            ]
        )->validate();

        $extension = match ($image->getMimeType()) {
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
            default => throw new RuntimeException(
                'Unsupported leaf image type.'
            ),
        };

        $filename = Str::uuid()->toString().'.'.$extension;

        $path = Storage::disk('leaf_images')->putFileAs(
            'classifications',
            $image,
            $filename
        );

        if (! is_string($path) || $path === '') {
            throw new RuntimeException(
                'The leaf image could not be stored.'
            );
        }

        return $path;
    }
}