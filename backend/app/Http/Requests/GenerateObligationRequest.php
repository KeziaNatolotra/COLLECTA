<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class GenerateObligationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return in_array(
            $this->user()?->role,
            [
                'administrateur',
                'responsable_commune',
                'responsable_financière',
                'agent_collecteur',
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

            'affectation_id' => [
                'nullable',
                'exists:affectations,id',
            ],

            'periode_debut' => [
                'required',
                'date',
            ],

            'periode_fin' => [
                'required',
                'date',
                'after_or_equal:periode_debut',
            ],
        ];
    }
}