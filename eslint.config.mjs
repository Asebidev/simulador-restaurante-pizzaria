import tseslint from 'typescript-eslint';

export default tseslint.config(
    {
        // Vale para todo o código: nada de Math.random (todo sorteio passa pelo gerador com semente).
        files: ['src/**/*.ts'],
        languageOptions: { parser: tseslint.parser },
        rules: {
            'no-restricted-properties': ['error', {
                object: 'Math',
                property: 'random',
                message: 'Não use Math.random. Use o GeradorAleatorio (com semente).'
            }]
        }
    },
    {
        // Vale só para o domínio: ele é passivo e não pode importar motor nem eventos.
        files: ['src/dominio/**/*.ts'],
        rules: {
            'no-restricted-imports': ['error', {
                patterns: [{
                    group: ['**/motor/**', '**/eventos/**'],
                    message: 'O domínio não pode importar motor nem eventos.'
                }]
            }]
        }
    }
);