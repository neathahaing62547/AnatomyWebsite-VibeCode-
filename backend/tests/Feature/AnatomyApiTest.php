<?php

namespace Tests\Feature;

use Database\Seeders\AnatomySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AnatomyApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_model_catalogue_lists_available_assets(): void
    {
        $response = $this->getJson('/api/v1/anatomy/models');

        $response->assertOk()
            ->assertJsonCount(10, 'data')
            ->assertJsonPath('data.0.status', 'available')
            ->assertJsonPath('data.0.license', 'unverified')
            ->assertJsonPath('data.5.license', 'CC BY-SA 4.0');
    }

    public function test_search_validation_requires_a_query(): void
    {
        $this->getJson('/api/v1/anatomy/search')
            ->assertUnprocessable();
    }

    public function test_systems_endpoint_returns_all_eleven_systems_with_reconciled_khmer_names(): void
    {
        $this->seed(AnatomySeeder::class);

        $response = $this->getJson('/api/v1/anatomy/systems?locale=km');

        $response->assertOk()->assertJsonCount(11, 'data');
        $bySlug = collect($response->json('data'))->keyBy('slug');

        $this->assertSame('ប្រព័ន្ធគ្រោងឆ្អឹង', $bySlug['skeletal']['name']);
        $this->assertSame('ប្រព័ន្ធសរសៃឈាមបេះដូង', $bySlug['circulatory']['name']);
        $this->assertSame('ប្រព័ន្ធទឹករងៃ', $bySlug['lymphatic']['name']);
        $this->assertSame('ប្រព័ន្ធដង្ហើម', $bySlug['respiratory']['name']);
        $this->assertSame('ប្រព័ន្ធអង់ដូគ្រីន', $bySlug['endocrine']['name']);
    }

    public function test_structures_endpoint_eager_loads_translations_without_n_plus_one_queries(): void
    {
        $this->seed(AnatomySeeder::class);

        DB::flushQueryLog();
        DB::enableQueryLog();

        $response = $this->getJson('/api/v1/anatomy/structures?locale=km&per_page=50');
        $queries = DB::getQueryLog();

        $response->assertOk()->assertJsonCount(12, 'data');
        $translationQueries = collect($queries)->filter(
            fn (array $entry) => str_contains($entry['query'], 'anatomy_translations')
        );
        $this->assertCount(1, $translationQueries);
    }
}
