// O navegador não tem o módulo "fs" do Node. O CarregadorConfiguracao importa o "fs" para ler arquivos
// no terminal; na tela ele só é usado para validar objetos, então este arquivo vazio ocupa o lugar dele.
export function readFileSync(): never {
    throw new Error('Ler arquivos do disco não é possível no navegador.');
}
