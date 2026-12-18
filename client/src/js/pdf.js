// Geração de PDFs no navegador (nada é salvo no servidor).
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { url } from './url.js';
import { EVENTO, NUMEROS_PULADOS, categoriaPorId, ganhaCamiseta, TODOS_TAMANHOS, LIMITE_CAMISETAS_PADRAO, numeroDaPessoa } from '../../../shared/config.js';
import { formatarCPF, formatarCelular, formatarData, formatarNumero } from '../../../shared/validators.js';

const AZUL = [21, 101, 216];
const AZUL_ESCURO = [11, 31, 75];
const CINZA = [91, 107, 134];

let logoCache;
async function logo() {
  if (!logoCache) {
    const blob = await (await fetch(url('/img/logo-sm.png'))).blob();
    logoCache = await new Promise((ok, falha) => {
      const r = new FileReader();
      r.onload = () => ok(r.result);
      r.onerror = falha;
      r.readAsDataURL(blob);
    });
  }
  return logoCache;
}

// Desenha um card (estilo número de peito) na posição y
function desenharCard(doc, insc, y, logoData) {
  const x = 10;
  const w = 190;
  const h = 128;
  const kids = insc.categoria === 'KIDS';
  const cat = categoriaPorId(insc.categoria);

  doc.setDrawColor(...AZUL_ESCURO);
  doc.setLineWidth(0.6);
  doc.roundedRect(x, y, w, h, 3, 3);

  // faixa superior
  doc.setFillColor(...AZUL_ESCURO);
  doc.roundedRect(x, y, w, 14, 3, 3, 'F');
  doc.rect(x, y + 8, w, 6, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(EVENTO.titulo.toUpperCase(), x + 6, y + 9.3);
  doc.setFontSize(10);
  doc.text(`${EVENTO.dataCorridaBR}  ·  CONCENTRAÇÃO ${EVENTO.concentracao}`, x + w - 6, y + 9.3, { align: 'right' });

  // furos para o cordão (nos 4 cantos)
  const furos = [
    [x + 7, y + 19],
    [x + w - 7, y + 19],
    [x + 7, y + h - 7],
    [x + w - 7, y + h - 7],
  ];
  doc.setDrawColor(140, 140, 140);
  doc.setLineWidth(0.25);
  for (const [fx, fy] of furos) {
    doc.circle(fx, fy, 2.5);
    doc.line(fx - 3.5, fy, fx + 3.5, fy);
    doc.line(fx, fy - 3.5, fx, fy + 3.5);
  }

  // número gigante: ocupa toda a área central (ajusta o tamanho à largura disponível)
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...AZUL_ESCURO);
  const larguraMax = w - 28;
  const alturaMax = 72; // altura dos algarismos em mm
  let tamanho = alturaMax / (0.716 * 0.3528); // pt → altura real do algarismo
  doc.setFontSize(tamanho);
  const largura = doc.getTextWidth(insc.numero);
  if (largura > larguraMax) {
    tamanho *= larguraMax / largura;
    doc.setFontSize(tamanho);
  }
  doc.text(insc.numero, x + w / 2, y + 91, { align: 'center' });

  // faixa inferior: logo + nome + categoria
  const base = y + 95;
  doc.setDrawColor(210, 218, 232);
  doc.setLineWidth(0.3);
  doc.line(x + 14, base, x + w - 14, base);
  doc.addImage(logoData, 'PNG', x + 14, base + 2, 22, 24.4);

  const tx = x + 40;
  doc.setFillColor(...AZUL);
  const rotuloCat = cat ? cat.nome.toUpperCase() : insc.categoria;
  doc.setFontSize(11);
  const larguraSelo = doc.getTextWidth(rotuloCat) + 8;
  doc.roundedRect(x + w - 14 - larguraSelo, base + 2.5, larguraSelo, 7.5, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.text(rotuloCat, x + w - 14 - larguraSelo / 2, base + 7.7, { align: 'center' });

  doc.setTextColor(...CINZA);
  doc.setFontSize(7.5);
  doc.text(kids ? 'NOME DA CRIANÇA' : 'NOME', tx, base + 5);
  doc.setTextColor(...AZUL_ESCURO);
  doc.setFontSize(13);
  const linhasNome = doc.splitTextToSize(insc.nome.toUpperCase(), x + w - 14 - larguraSelo - 4 - tx).slice(0, 2);
  doc.text(linhasNome, tx, base + 10.5);

  let yInfo = base + 10.5 + linhasNome.length * 5.2;
  if (kids) {
    doc.setTextColor(...CINZA);
    doc.setFontSize(8.5);
    doc.text(`RESPONSÁVEL: ${insc.responsavelNome.toUpperCase()}`, tx, yInfo);
  }

  doc.setTextColor(...CINZA);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text(
    `${EVENTO.local}  ·  ${EVENTO.percurso}  ·  Concentração ${EVENTO.concentracao}  ·  Realização: ${EVENTO.realizacao}`,
    tx,
    y + h - 3,
  );
}

/** Comprovante: uma página A4 com dois cards iguais (linha de corte no meio). */
export async function gerarComprovante(insc) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const logoData = await logo();
  desenharCard(doc, insc, 10, logoData);
  // linha de corte
  doc.setDrawColor(150, 150, 150);
  doc.setLineDashPattern([2, 2], 0);
  doc.line(5, 148.5, 205, 148.5);
  doc.setLineDashPattern([], 0);
  doc.setFontSize(7);
  doc.setTextColor(150, 150, 150);
  doc.text('recorte aqui  ·  fure nos círculos dos cantos para passar o cordão', 105, 147, { align: 'center' });
  desenharCard(doc, insc, 159, logoData);
  doc.setProperties({ title: `Comprovante de inscrição Nº ${insc.numero}` });
  doc.save(`comprovante-inscricao-${insc.numero}.pdf`);
}

/**
 * Relação de inscritos (área administrativa).
 * limite: último número da lista (ex. 102 → 100 primeiros, com 13 e 22 em branco).
 */
export async function gerarRelacao(lista, { limite, titulo, limiteCamisetas = LIMITE_CAMISETAS_PADRAO } = {}) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
  const logoData = await logo();
  const ordenada = [...lista].sort((a, b) => a.numeroInt - b.numeroInt);

  const linhas = [];
  const maior = limite ?? Math.max(0, ...ordenada.map((i) => i.numeroInt));
  const porNumero = new Map(ordenada.map((i) => [i.numeroInt, i]));
  for (let n = 1; n <= maior; n++) {
    const i = porNumero.get(n);
    if (i) {
      linhas.push([
        i.numero,
        i.nome,
        categoriaPorId(i.categoria)?.nome ?? i.categoria,
        i.sexo === 'F' ? 'F' : 'M',
        `${formatarData(i.nascimento)} (${i.idade})`,
        formatarCPF(i.cpf),
        formatarCelular(i.celular),
        i.responsavelNome ? `${i.responsavelNome} (${formatarCPF(i.responsavelCpf)})` : '',
        ganhaCamiseta(i, limiteCamisetas) ? i.camiseta : '',
      ]);
    } else if (NUMEROS_PULADOS.includes(n)) {
      linhas.push([formatarNumero(n), '', '', '', '', '', '', '', '']); // número reservado: em branco
    }
  }

  doc.addImage(logoData, 'PNG', 10, 6, 18, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(...AZUL_ESCURO);
  doc.text(`${EVENTO.titulo} — Relação de inscritos${limite ? ` (${titulo ? `${titulo}: ` : ''}nº 001 a ${formatarNumero(limite)})` : ''}`, 32, 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...CINZA);
  doc.text(
    `Corrida: ${EVENTO.dataCorridaBR} · Gerado em ${new Date().toLocaleString('pt-BR')} · Inscritos: ${ordenada.filter((i) => !limite || i.numeroInt <= limite).length}`,
    32,
    20,
  );

  autoTable(doc, {
    startY: 30,
    head: [['Nº', 'Nome', 'Categoria', 'Sexo', 'Nascimento (idade)', 'CPF', 'Celular', 'Responsável (Kids)', 'Camiseta']],
    body: linhas,
    styles: { fontSize: 8.5, cellPadding: 1.8 },
    headStyles: { fillColor: AZUL_ESCURO },
    alternateRowStyles: { fillColor: [243, 246, 251] },
    columnStyles: { 0: { fontStyle: 'bold', textColor: AZUL, cellWidth: 12 } },
    didDrawPage: () => {
      doc.setFontSize(8);
      doc.setTextColor(...CINZA);
      doc.text(`Página ${doc.getNumberOfPages()}`, 287, 205, { align: 'right' });
    },
  });

  // total de camisetas por tamanho (para a encomenda)
  const contagem = TODOS_TAMANHOS.map((t) => [t, ordenada.filter((i) => ganhaCamiseta(i, limiteCamisetas) && i.camiseta === t).length]).filter(([, q]) => q);
  if (contagem.length) {
    const yFinal = doc.lastAutoTable.finalY + 8;
    if (yFinal > 195) doc.addPage();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...AZUL_ESCURO);
    doc.text(
      `Camisetas (${limiteCamisetas} primeiros, nº 001 a ${formatarNumero(numeroDaPessoa(limiteCamisetas))}): ${contagem.map(([t, q]) => `${t}: ${q}`).join('  ·  ')}  —  total ${contagem.reduce((s, [, q]) => s + q, 0)}`,
      14,
      yFinal > 195 ? 20 : yFinal,
    );
  }

  doc.save(`relacao-inscritos${limite ? `-${titulo ? titulo.replace(/ +/g, '-') : `ate-${limite}`}` : ''}.pdf`);
}
