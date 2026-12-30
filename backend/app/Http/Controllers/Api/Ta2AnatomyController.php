<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Ta2AnatomyRecord;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class Ta2AnatomyController extends Controller
{
    public function summary(): JsonResponse
    {
        $counts = Ta2AnatomyRecord::query()
            ->selectRaw('match_status, count(*) as total')
            ->groupBy('match_status')
            ->pluck('total', 'match_status')
            ->map(fn ($total) => (int) $total);

        return response()->json([
            'data' => [
                'total_ta2_records' => Ta2AnatomyRecord::query()->count(),
                'matched_records' => Ta2AnatomyRecord::query()->whereIn('match_status', ['exact_id', 'exact_name', 'verified_side_suffix_alias'])->count(),
                'ambiguous_records' => (int) ($counts['ambiguous'] ?? 0),
                'unmatched_records' => (int) ($counts['unmatched'] ?? 0),
                'match_status_counts' => $counts,
                'hierarchy_records' => Ta2AnatomyRecord::query()->whereNotNull('parent_ta2_id')->count(),
            ],
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'q' => ['nullable', 'string', 'max:120'],
            'system' => ['nullable', 'string', 'max:80'],
            'category' => ['nullable', 'string', 'max:120'],
            'match_status' => ['nullable', 'string', 'in:exact_id,exact_name,verified_side_suffix_alias,ambiguous,unmatched'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $query = Ta2AnatomyRecord::query();
        $this->applyFilters($query, $validated);
        $records = $query->orderBy('english_name')->orderBy('ta2_id')->paginate($validated['per_page'] ?? 40);

        return response()->json([
            'data' => $records->getCollection()->map(fn (Ta2AnatomyRecord $record) => $this->payload($record))->values(),
            'meta' => [
                'current_page' => $records->currentPage(),
                'last_page' => $records->lastPage(),
                'per_page' => $records->perPage(),
                'total' => $records->total(),
            ],
        ]);
    }

    public function search(Request $request): JsonResponse
    {
        $validated = $request->validate(['q' => ['required', 'string', 'min:2', 'max:120']]);
        $query = Ta2AnatomyRecord::query();
        $this->applyFilters($query, $validated);
        $records = $query->orderByRaw("case when match_status in ('exact_id', 'exact_name', 'verified_side_suffix_alias') then 0 else 1 end")
            ->orderBy('english_name')->limit(100)->get();

        return response()->json(['data' => $records->map(fn (Ta2AnatomyRecord $record) => $this->payload($record))->values()]);
    }

    public function show(string $ta2Id): JsonResponse
    {
        $record = Ta2AnatomyRecord::query()->with(['parent', 'children'])->findOrFail($ta2Id);

        return response()->json([
            'data' => [
                ...$this->payload($record),
                'parent' => $record->parent ? $this->payload($record->parent) : null,
                'children' => $record->children->map(fn (Ta2AnatomyRecord $child) => $this->payload($child))->values(),
            ],
        ]);
    }

    private function applyFilters(Builder $query, array $filters): void
    {
        if (! empty($filters['q'])) {
            $term = trim($filters['q']);
            $query->where(function (Builder $names) use ($term): void {
                foreach (['ta2_id', 'english_name', 'latin_name', 'french_name', 'spanish_name', 'portuguese_name', 'italian_name', 'parsi_name', 'blender_object_name'] as $column) {
                    $names->orWhere($column, 'like', '%'.$term.'%');
                }
            });
        }
        if (! empty($filters['system'])) $query->where('system', $filters['system']);
        if (! empty($filters['category'])) $query->where('category', $filters['category']);
        if (! empty($filters['match_status'])) $query->where('match_status', $filters['match_status']);
    }

    private function payload(Ta2AnatomyRecord $record): array
    {
        return [
            'ta2_id' => $record->ta2_id,
            'name' => $record->english_name,
            'english_name' => $record->english_name,
            'latin_name' => $record->latin_name,
            'translations' => $record->translations ?? [],
            'parent_ta2_id' => $record->parent_ta2_id,
            'category' => $record->category,
            'system' => $record->system,
            'blender_object_name' => $record->blender_object_name,
            'glb_model_path' => $record->glb_model_path,
            'match_status' => $record->match_status,
            'match_metadata' => $record->match_metadata ?? [],
        ];
    }
}
