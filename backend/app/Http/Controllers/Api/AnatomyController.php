<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AnatomyStructure;
use App\Models\AnatomySystem;
use App\Models\AnatomyReferenceImage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AnatomyController extends Controller {
    public function images( Request $request ): JsonResponse {
        $request->validate( [
            'system' => [ 'nullable', 'string', 'max:40' ],
            'q' => [ 'nullable', 'string', 'max:100' ],
            'per_page' => [ 'nullable', 'integer', 'min:1', 'max:150' ],
            'page' => [ 'nullable', 'integer', 'min:1' ],
        ] );

        $query = AnatomyReferenceImage::query()->orderBy( 'id' );
        if ( $request->filled( 'system' ) ) $query->where( 'system_slug', $request->string( 'system' ) );
        if ( $request->filled( 'q' ) ) {
            $term = trim( ( string ) $request->string( 'q' ) );
            $query->where( fn ( $images ) => $images->where( 'title', 'like', "%{$term}%" )->orWhere( 'view', 'like', "%{$term}%" ) );
        }

        $images = $query->paginate( ( int ) $request->integer( 'per_page', 150 ) );
        return response()->json( [
            'data' => $images->getCollection()->map( fn ( AnatomyReferenceImage $image ) => [
                'imageId' => $image->image_id,
                'systemId' => $image->system_slug,
                'title' => $image->title,
                'description' => $image->title,
                'anatomicalView' => $image->view ? ucfirst( $image->view ).' view' : 'Reference image',
                'view' => $image->view,
                'imagePath' => '/'.ltrim( $image->image_path, '/' ),
                'sourceWebsite' => $image->source_website,
                'sourceUrl' => $image->source_url,
                'attribution' => $image->attribution ?? $image->source_website,
                'license' => $image->license ?? 'Not provided with supplied files',
            ] ),
            'meta' => [
                'current_page' => $images->currentPage(),
                'last_page' => $images->lastPage(),
                'per_page' => $images->perPage(),
                'total' => $images->total(),
            ],
        ] );
    }

    private function locale( Request $request ): string {
        $locale = $request->query( 'locale', 'en' );
        return in_array( $locale, [ 'km', 'en', 'fr' ], true ) ? $locale : 'en';
    }

    private function structurePayload( AnatomyStructure $structure, string $locale ): array {
        $translations = $structure->relationLoaded( 'translations' )
            ? $structure->translations
            : $structure->translations()->get();
        $translation = $translations->firstWhere( 'locale', $locale )
            ?? $translations->firstWhere( 'locale', 'en' );

        return [
            'id' => $structure->id,
            'slug' => $structure->slug,
            'object_id' => $structure->object_id,
            'scientific_name' => $structure->scientific_name,
            'structure_type' => $structure->structure_type,
            'is_visible' => $structure->is_visible,
            'exploded_y' => $structure->exploded_y,
            'name' => $translation?->name,
            'description' => $translation?->description,
            'function' => $translation?->function,
            'location' => $translation?->location,
            'educational_notes' => $translation?->educational_notes,
            'parent_id' => $structure->parent_id,
            'system_id' => $structure->system_id,
        ];
    }

    public function systems( Request $request ): JsonResponse {
        $locale = $this->locale( $request );
        $names = [
            'skeletal' => [ 'en' => 'Skeletal', 'km' => 'ប្រព័ន្ធគ្រោងឆ្អឹង', 'fr' => 'Squelettique' ],
            'muscular' => [ 'en' => 'Muscular', 'km' => 'ប្រព័ន្ធសាច់ដុំ', 'fr' => 'Musculaire' ],
            'nervous' => [ 'en' => 'Nervous', 'km' => 'ប្រព័ន្ធប្រសាទ', 'fr' => 'Nerveux' ],
            'circulatory' => [ 'en' => 'Cardiovascular', 'km' => 'ប្រព័ន្ធសរសៃឈាមបេះដូង', 'fr' => 'Cardiovasculaire' ],
            'lymphatic' => [ 'en' => 'Lymphatic', 'km' => 'ប្រព័ន្ធទឹករងៃ', 'fr' => 'Lymphatique' ],
            'respiratory' => [ 'en' => 'Respiratory', 'km' => 'ប្រព័ន្ធដង្ហើម', 'fr' => 'Respiratoire' ],
            'digestive' => [ 'en' => 'Digestive', 'km' => 'ប្រព័ន្ធរំលាយអាហារ', 'fr' => 'Digestif' ],
            'urinary' => [ 'en' => 'Urinary', 'km' => 'ប្រព័ន្ធទឹកនោម', 'fr' => 'Urinaire' ],
            'reproductive' => [ 'en' => 'Reproductive', 'km' => 'ប្រព័ន្ធបន្តពូជ', 'fr' => 'Reproducteur' ],
            'endocrine' => [ 'en' => 'Endocrine', 'km' => 'ប្រព័ន្ធអង់ដូគ្រីន', 'fr' => 'Endocrinien' ],
            'integumentary' => [ 'en' => 'Integumentary', 'km' => 'ប្រព័ន្ធស្បែក', 'fr' => 'Tégumentaire' ],
        ];
        $systems = AnatomySystem::orderBy( 'slug' )->get()->map( fn ( $system ) => [
            'id' => $system->id,
            'slug' => $system->slug,
            'icon' => $system->icon,
            'name' => $names[ $system->slug ][ $locale ] ?? ucfirst( $system->slug ),
        ] );
        return response()->json( [ 'data' => $systems ] );
    }

    public function system( string $id, Request $request ): JsonResponse {
        $system = AnatomySystem::findOrFail( $id );
        $locale = $this->locale( $request );
        $structures = $system->structures()->with( 'translations' )->get()
        ->map( fn ( $structure ) => $this->structurePayload( $structure, $locale ) );
        return response()->json( [ 'data' => [ 'id' => $system->id, 'slug' => $system->slug, 'structures' => $structures ] ] );
    }

    public function structures( Request $request ): JsonResponse {
        $locale = $this->locale( $request );
        $query = AnatomyStructure::query()->with( 'translations' );
        if ( $request->filled( 'system' ) ) $query->whereHas( 'system', fn ( $q ) => $q->where( 'slug', $request->string( 'system' ) ) );
        $structures = $query->paginate( ( int ) $request->integer( 'per_page', 50 ) );
        $structures->setCollection( $structures->getCollection()->map( fn ( $structure ) => $this->structurePayload( $structure, $locale ) ) );
        return response()->json( [ 'data' => $structures->items(), 'meta' => [ 'current_page' => $structures->currentPage(), 'last_page' => $structures->lastPage(), 'total' => $structures->total() ] ] );
    }

    public function structure( string $id, Request $request ): JsonResponse {
        $structure = AnatomyStructure::with( [ 'translations', 'children.translations' ] )->findOrFail( $id );
        $locale = $this->locale( $request );
        $payload = $this->structurePayload( $structure, $locale );
        $payload[ 'children' ] = $structure->children->map( fn ( $child ) => $this->structurePayload( $child, $locale ) );
        return response()->json( [ 'data' => $payload ] );
    }

    public function details( string $id, Request $request ): JsonResponse {
        $structure = AnatomyStructure::with( [ 'translations', 'media' ] )->findOrFail( $id );
        $locale = $this->locale( $request );
        $payload = $this->structurePayload( $structure, $locale );
        $payload[ 'media' ] = $structure->media;
        return response()->json( [ 'data' => $payload ] );
    }

    public function related( string $id, Request $request ): JsonResponse {
        $structure = AnatomyStructure::findOrFail( $id );
        $locale = $this->locale( $request );
        $related = $structure->related()->with( 'translations' )->get()
        ->map( fn ( $item ) => $this->structurePayload( $item, $locale ) );
        return response()->json( [ 'data' => $related ] );
    }

    public function search( Request $request ): JsonResponse {
        $request->validate( [ 'q' => [ 'required', 'string', 'min:2', 'max:100' ] ] );
        $locale = $this->locale( $request );
        $term = trim( ( string ) $request->string( 'q' ) );
        $results = AnatomyStructure::with( 'translations' )->whereHas( 'translations', fn ( $q ) => $q->where( 'locale', $locale )->where( 'name', 'like', "%{$term}%" ) )
        ->orWhere( 'scientific_name', 'like', "%{$term}%" )
        ->limit( 20 )->get()
        ->map( fn ( $structure ) => $this->structurePayload( $structure, $locale ) );
        return response()->json( [ 'data' => $results ] );
    }

    public function models( Request $request ): JsonResponse {
        $models = [
            [ 'id' => 'brain-cross-section', 'file' => 'brain-cross-section.glb', 'name' => 'Brain cross-section', 'structures' => 1, 'license' => 'unverified', 'attribution' => null ],
            [ 'id' => 'heart-cross-section', 'file' => 'heart-cross-section.glb', 'name' => 'Heart cross-section', 'structures' => 1, 'license' => 'unverified', 'attribution' => null ],
            [ 'id' => 'uterus', 'file' => 'uterus.glb', 'name' => 'Uterus', 'structures' => 1, 'license' => 'unverified', 'attribution' => null ],
            [ 'id' => 'liver', 'file' => 'liver.glb', 'name' => 'Liver', 'structures' => 1, 'license' => 'unverified', 'attribution' => null ],
            [ 'id' => 'heart-lungs', 'file' => 'heart-lungs.glb', 'name' => 'Heart and lungs', 'structures' => 1, 'license' => 'unverified', 'attribution' => null ],
            [ 'id' => 'thorax-organs', 'file' => 'organs-thorax.glb', 'name' => 'Thoracic organs', 'structures' => 6, 'license' => 'CC BY-SA 4.0', 'attribution' => 'Derived from Z-Anatomy and BodyParts3D; converted by Marrow.' ],
            [ 'id' => 'thorax-nerves', 'file' => 'nervous-thorax.glb', 'name' => 'Thoracic nerves', 'structures' => 11, 'license' => 'CC BY-SA 4.0', 'attribution' => 'Derived from Z-Anatomy and BodyParts3D; converted by Marrow.' ],
            [ 'id' => 'thorax-vessels', 'file' => 'vascular-thorax.glb', 'name' => 'Thoracic vessels', 'structures' => 19, 'license' => 'CC BY-SA 4.0', 'attribution' => 'Derived from Z-Anatomy and BodyParts3D; converted by Marrow.' ],
            [ 'id' => 'head-nerves', 'file' => 'nervous-head.glb', 'name' => 'Brain and head nerves', 'structures' => 58, 'license' => 'CC BY-SA 4.0', 'attribution' => 'Derived from Z-Anatomy and BodyParts3D; converted by Marrow.' ],
            [ 'id' => 'abdomen-organs', 'file' => 'organs-abdomen.glb', 'name' => 'Abdominal organs', 'structures' => 11, 'license' => 'CC BY-SA 4.0', 'attribution' => 'Derived from Z-Anatomy and BodyParts3D; converted by Marrow.' ],
        ];
        return response()->json( [ 'data' => array_map( fn ( $model ) => [
            ...$model,
            'format' => 'glb',
            'status' => 'available',
            'url' => '/landing/models/'.$model[ 'file' ],
        ], $models ) ] );
    }
}
