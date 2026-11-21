<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreTaxeRequest extends FormRequest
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
        return [
            'code' => [
                'required',
                'string',
                'max:50',
                'unique:taxes,code',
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
                Rule::in(['surface', 'nombre_unites', 'jour_stand']),
            ],

            'tarif_unitaire' => [
                'nullable',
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

    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            if (
                $this->input('type_montant') === 'fixe'
                && !$this->filled('montant_fixe')
            ) {
                $validator->errors()->add(
                    'montant_fixe',
                    'Le montant fixe est obligatoire.'
                );
            }

            if (
                $this->input('type_montant') === 'regle'
                && !$this->filled('regle_calcul')
            ) {
                $validator->errors()->add(
                    'regle_calcul',
                    'La règle de calcul est obligatoire.'
                );
            }

            if (
                $this->input('type_montant') === 'regle'
                && !$this->filled('base_calcul')
            ) {
                $validator->errors()->add(
                    'base_calcul',
                    'La base de calcul est obligatoire pour une taxe calculée.'
                );
            }

            if (
                $this->input('type_montant') === 'regle'
                && !$this->filled('tarif_unitaire')
            ) {
                $validator->errors()->add(
                    'tarif_unitaire',
                    'Le tarif unitaire est obligatoire pour une taxe calculée.'
                );
            }
        });
    }
}