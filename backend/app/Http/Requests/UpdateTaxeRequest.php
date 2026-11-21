<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateTaxeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return in_array(
            $this->user()?->role,
            [
                'administrateur',
                'responsable_financière',
            ],
            true
        );
    }

    public function rules(): array
    {
        $taxeId = $this->route('taxe')?->id;

        return [
            'code' => [
                'required',
                'string',
                'max:50',
                Rule::unique('taxes', 'code')->ignore($taxeId),
            ],

            'libelle' => [
                'required',
                'string',
                'max:150',
            ],

            'description' => [
                'nullable',
                'string',
            ],

            'nature' => [
                'required',
                Rule::in(['taxe', 'redevance']),
            ],

            'type_montant' => [
                'required',
                Rule::in(['fixe', 'regle']),
            ],

            'montant_fixe' => [
                'nullable',
                'numeric',
                'min:0',
            ],

            'regle_calcul' => [
                'nullable',
                'string',
                'max:2000',
            ],

            'base_calcul' => [
                'nullable',
                'required_if:type_montant,regle',
                Rule::in(['surface', 'nombre_unites', 'jour_stand']),
            ],

            'tarif_unitaire' => [
                'nullable',
                'required_if:type_montant,regle',
                'numeric',
                'min:0',
            ],

            'penalite_type' => [
                'required',
                Rule::in([
                    'aucune',
                    'fixe',
                    'pourcentage',
                ]),
            ],

            'penalite_valeur' => [
                'required',
                'numeric',
                'min:0',
            ],

            'is_active' => [
                'boolean',
            ],
        ];
    }
}