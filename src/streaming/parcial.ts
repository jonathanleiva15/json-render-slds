// JSON parcial del streaming de Gemini: mientras el modelo escribe la respuesta (un objeto con listas de primer nivel:
// pantallas, campos, relacionadas, etapas, bloques…), corta el texto en el último ítem de lista que ya cerró y le
// agrega los cierres que faltan. Así el front arma las piezas que ya llegaron sin esperar la respuesta entera.
// Es incremental: cada pedazo se recorre una sola vez.

export class Cortador {
  private texto = ''
  private pila: string[] = []
  private enCadena = false
  private escape = false
  /** Último punto donde cortar sin romper nada, y los cierres que hacen falta ahí. */
  private corte = 0
  private cierres = ''
  private entregado = 0

  /** Suma un pedazo; devuelve un JSON válido con lo completo hasta ahora, o null si no cerró ningún ítem nuevo. */
  agregar(pedazo: string): string | null {
    const desde = this.texto.length
    this.texto += pedazo
    for (let i = desde; i < this.texto.length; i++) {
      const ch = this.texto[i]
      if (this.enCadena) {
        if (this.escape) this.escape = false
        else if (ch === '\\') this.escape = true
        else if (ch === '"') {
          this.enCadena = false
          // una cadena suelta dentro de una lista de primer nivel (por ejemplo «pendientes») es un ítem completo
          if (this.enListaDePrimerNivel()) this.marcar(i + 1)
        }
        continue
      }
      if (ch === '"') this.enCadena = true
      else if (ch === '{' || ch === '[') this.pila.push(ch)
      else if (ch === '}' || ch === ']') {
        this.pila.pop()
        // cerró un ítem de una lista de primer nivel, o un valor entero del objeto raíz
        if (this.pila.length === 1 || this.enListaDePrimerNivel()) this.marcar(i + 1)
      }
    }
    if (this.corte <= this.entregado) return null
    this.entregado = this.corte
    return this.texto.slice(0, this.corte) + this.cierres
  }

  private enListaDePrimerNivel() {
    return this.pila.length === 2 && this.pila[0] === '{' && this.pila[1] === '['
  }

  private marcar(pos: number) {
    this.corte = pos
    this.cierres = this.pila.slice().reverse().map((c) => (c === '{' ? '}' : ']')).join('')
  }
}
