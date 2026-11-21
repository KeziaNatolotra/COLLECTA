<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePeriodiciteRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->role === 'administrateur'
            || $this->user()?->role === 'responsable_financière';
    }

    public function rules(): array
    {
        return [
            'code' => [
                'required',
                'string',
                'max:50',
                'unique:periodicites,code',
            ],

            'libelle' => [
                'required',
                'string',
                'max:100',
            ],

            'frequence' => [
                'required',
                Rule::in([
                    'journaliere',
                    'hebdomadaire',
                    'mensuelle',
                    'trimestrielle',
                    'semestrielle',
                    'annuelle',
                    'ponctuelle',
                    'personnalisee',
                ]),
            ],

            'jour_echeance' => [
                'nullable',
                'integer',
                'between:1,31',
            ],

            'mois_echeance' => [
                'nullable',
                'integer',
                'between:1,12',
            ],

            'delai_echeance_jours' => [
                'required',
                'integer',
                'min:0',
            ],

            'date_debut' => [
                'nullable',
                'date',
            ],

            'date_fin' => [
                'nullable',
                'date',
                'after_or_equal:date_debut',
            ],

            'regles_echeance' => [
                'nullable',
                'array',
            ],

            'description' => [
                'nullable',
                'string',
            ],

            'is_active' => [
                'boolean',
            ],
        ];
    }
}