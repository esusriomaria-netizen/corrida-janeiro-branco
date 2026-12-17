import '../common.js';
import { htmlCategorias } from '../categorias-html.js';
import { AVISO_CATEGORIA_HTML } from '../../../../shared/config.js';

document.getElementById('categorias').innerHTML = htmlCategorias();
document.getElementById('aviso').innerHTML = AVISO_CATEGORIA_HTML;

// rola até a categoria indicada no link (#kids, #master…) depois de renderizar
if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
