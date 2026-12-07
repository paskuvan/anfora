# Ánfora

Registro personal de medidas corporales: anota tu peso y tus medidas (pecho, cintura, cadera, muslo, brazo, cuello) y mira tu evolución en el tiempo.

## Versión 1

- Formulario de medición con guía de cómo medir cada zona
- Indicadores calculados: IMC, índice cintura-cadera, índice cintura-altura y % de grasa estimado (RFM)
- Gráfico de evolución por medida
- Historial con la diferencia respecto a la medición anterior
- Respaldo: descargar y restaurar los datos en JSON

Los datos se guardan **solo en el navegador** (localStorage); nada se envía a un servidor.

> Los indicadores son orientativos y no reemplazan una evaluación profesional.

## Desarrollo

```bash
npm install
npm run dev
```

Abre http://localhost:3000.

Stack: Next.js (App Router) · TypeScript · Tailwind CSS · Recharts.
