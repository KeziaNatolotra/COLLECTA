<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateAffectationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return in_array(
            $this->user()?->role,
            [
                'administrateur',
                'responsable_commune',
                'responsable_financière',
            ],
            true
        );
    }

    public function rules(): array
    {
        return [
            'taxe_id' => [
                'required',
                'exists:taxes,id',
            ],

            'contribuable_id' => [
                'required',
                'exists:users,id',
            ],

            'categorie_contribuable' => [
                'nullable',
                'string',
                'max:100',
            ],

            'zone' => [
                'nullable',
                'string',
                'max:150',
            ],

            'marche' => [
                'nullable',
                'string',
                'max:150',
            ],

            'secteur' => [
                'nullable',
                'string',
                'max:150',
            ],

            'date_debut' => [
                'required',
                'date',
            ],

            'date_fin' => [
                'nullable',
                'date',
                'after_or_equal:date_debut',
            ],

            'is_active' => [
                'boolean',
            ],

            'observations' => [
                'nullable',
                'string',
            ],
        ];
    }
}