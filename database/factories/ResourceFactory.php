<?php

namespace Database\Factories;

use App\Models\Resource;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Resource>
 */
class ResourceFactory extends Factory
{
    public function definition(): array
    {
        return [
            'title'            => fake()->unique()->sentence(fake()->numberBetween(3, 6)),
            'description'      => fake()->paragraph(3),
            'file_path'        => 'resources/pdfs/' . Str::uuid() . '.pdf',
            'obfuscated_token' => Str::random(40),
            'page_count'       => fake()->numberBetween(20, 600),
            'file_size'        => fake()->numberBetween(200_000, 10_000_000),
            'uploaded_by'      => null,
        ];
    }
}
