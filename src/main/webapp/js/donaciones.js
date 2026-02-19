const modal = document.getElementById("modalDonacion");
const form = document.getElementById("formDonacion");
const tipoDonacionSelect = document.getElementById("tipoDonacion");
const seccionEspecie = document.getElementById("seccionEspecie");
const labelCantidad = document.getElementById("labelCantidad");
const btnGuardarDonacion = document.getElementById("btnGuardarDonacion");
const accionDonacionInput = document.getElementById("accionDonacion");
const idDonacionInput = document.getElementById("idDonacion");
const motivoEdicionInput = document.getElementById("motivoEdicion");
const idItemSelect = document.getElementById("idItem");
const crearNuevoItemCheck = document.getElementById("crearNuevoItem");
const nuevoItemFields = document.getElementById("nuevoItemFields");
const itemCategoriaSelect = document.getElementById("itemCategoria");
const itemCategoriaOtro = document.getElementById("itemCategoriaOtro");
const itemCategoriaValor = document.getElementById("itemCategoriaValor");
const itemUnidadSelect = document.getElementById("itemUnidadMedida");
const itemUnidadOtro = document.getElementById("itemUnidadMedidaOtro");
const itemUnidadValor = document.getElementById("itemUnidadMedidaValor");
const donacionAnonimaCheck = document.getElementById("donacionAnonima");
const donanteFields = document.getElementById("donanteFields");
const dniDonanteInput = document.getElementById("dniDonante");
const buscarDonacionesInput = document.getElementById("buscarDonaciones");
const PAGINA_TAMANO = 5;

// --- Lookup (DNI / RUC) using your provided APIs ---
// NOTE: token is exposed client-side because you provided the URL/token. If you prefer the token secret
// I can add a server-side proxy endpoint that calls the external API and avoids CORS / token exposure.
const RUC_API_TEMPLATE = 'https://dniruc.apisperu.com/api/v1/ruc/{ident}?token=eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJlbWFpbCI6ImtmZW50eWdlbjAyNDVAZ21haWwuY29tIn0.JaGeW7g-XS7gcGqBFj7_mnNTgXwFg-THOxxgkLsfJaU';
const DNI_API_TEMPLATE = 'https://dniruc.apisperu.com/api/v1/dni/{ident}?token=eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJlbWFpbCI6ImtmZW50eWdlbjAyNDVAZ21haWwuY29tIn0.JaGeW7g-XS7gcGqBFj7_mnNTgXwFg-THOxxgkLsfJaU';

function debounce(fn, delay = 400) {
    let timer = null;
    return function(...args) {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), delay);
    };
}

async function fetchDonanteByIdent() {
    if (!dniDonanteInput) return;
    const tipo = (tipoDonanteSelect?.value || 'PERSONA').toUpperCase();
    const ident = (dniDonanteInput.value || '').trim();
    const statusEl = document.getElementById('identLookupStatus');
    if (!ident) {
        if (statusEl) statusEl.textContent = '';
        return;
    }
    if (tipo === 'PERSONA' && ident.length !== 8) {
        if (statusEl) statusEl.textContent = '';
        return;
    }
    if ((tipo === 'EMPRESA' || tipo === 'GRUPO') && ident.length !== 11) {
        if (statusEl) statusEl.textContent = '';
        return;
    }

    if (statusEl) statusEl.textContent = 'Buscando información...';
    try {
        const url = tipo === 'PERSONA'
            ? DNI_API_TEMPLATE.replace('{ident}', encodeURIComponent(ident))
            : RUC_API_TEMPLATE.replace('{ident}', encodeURIComponent(ident));
        const resp = await fetch(url);
        if (!resp.ok) throw new Error('No encontrado');
        const data = await resp.json();

        let nombre = '';
        if (tipo === 'PERSONA') {
            nombre = data.nombre_completo || data.nombre_completo_inei || data.nombre || (data.nombres ? ([data.nombres, data.apellidoPaterno, data.apellidoMaterno].filter(Boolean).join(' ')) : '');
        } else {
            nombre = data.razon_social || data.nombre_o_razon_social || data.razonSocial || data.nombre || '';
        }

        if (nombre) {
            const nombreInput = document.getElementById('nombreDonante');
            if (nombreInput) nombreInput.value = nombre;
            if (tipo === 'PERSONA') {
                if (tipoDonanteSelect) tipoDonanteSelect.value = 'PERSONA';
            } else {
                if (tipoDonanteSelect) tipoDonanteSelect.value = 'EMPRESA';
            }
            actualizarDonante();
            if (statusEl) statusEl.textContent = 'Autocompletado';
        } else {
            if (statusEl) statusEl.textContent = 'No se encontró nombre en la respuesta';
        }
    } catch (err) {
        console.error('Lookup identificador:', err);
        if (statusEl) statusEl.textContent = 'Error al consultar API';
    }
    setTimeout(() => {
        const statusEl2 = document.getElementById('identLookupStatus');
        if (statusEl2) statusEl2.textContent = '';
    }, 3500);
}

const debouncedFetchIdent = debounce(fetchDonanteByIdent, 450);

if (dniDonanteInput) {
    dniDonanteInput.addEventListener('input', function () {
        const tipo = (tipoDonanteSelect?.value || 'PERSONA').toUpperCase();
        const v = (this.value || '').trim();
        if ((tipo === 'PERSONA' && v.length === 8) || ((tipo === 'EMPRESA' || tipo === 'GRUPO') && v.length === 11)) {
            debouncedFetchIdent();
        } else {
            const st = document.getElementById('identLookupStatus');
            if (st) st.textContent = '';
        }
    });
    dniDonanteInput.addEventListener('blur', function () {
        fetchDonanteByIdent();
    });
}

// Escuchar cambios para actualizar campos del donante
const tipoDonanteSelect = document.getElementById("tipoDonante");
if (tipoDonanteSelect) tipoDonanteSelect.addEventListener("change", actualizarDonante);
if (donacionAnonimaCheck) donacionAnonimaCheck.addEventListener("change", actualizarDonante);

// Validación antes de enviar (regla: Empresa/Grupo -> RUC + (correo|telefono); Persona -> nombre + (correo|telefono))
if (form) {
    form.addEventListener("submit", function (e) {
        const anonima = donacionAnonimaCheck && donacionAnonimaCheck.checked;
        if (anonima) return; // si es anónima no validamos campos del donante aquí

        const tipoVal = (tipoDonanteSelect ? (tipoDonanteSelect.value || "PERSONA") : "PERSONA").toUpperCase();
        const identVal = (document.getElementById("dniDonante")?.value || "").trim();
        const nombre = (document.getElementById("nombreDonante")?.value || "").trim();
        const correo = (document.getElementById("correoDonante")?.value || "").trim();
        const telefono = (document.getElementById("telefonoDonante")?.value || "").trim();

        if (tipoVal === "PERSONA") {
            if (!identVal) {
                alert("Para persona: ingresa el DNI del donante.");
                e.preventDefault();
                return false;
            }
            if (!nombre) {
                alert("Para persona: ingresa el nombre del donante.");
                e.preventDefault();
                return false;
            }
            if (!correo && !telefono) {
                alert("Para persona: ingresa al menos correo o teléfono del donante.");
                e.preventDefault();
                return false;
            }
        } else {
            // Empresa / Grupo -> identVal contiene RUC en este modo
            if (!identVal) {
                alert("Para empresa/grupo es obligatorio el RUC.");
                e.preventDefault();
                return false;
            }
            if (!nombre) {
                alert("Para empresa/grupo: ingresa la razón social del donante.");
                e.preventDefault();
                return false;
            }
            if (!correo && !telefono) {
                alert("Para empresa/grupo: ingresa al menos correo o teléfono del donante.");
                e.preventDefault();
                return false;
            }
        }

        // Normalizar campos (mantener lógica existente)
        normalizarCamposNuevoItemAntesDeEnviar();
        return true;
    });
}
let paginaActual = 1;
let totalPaginas = 1;
let donacionOriginal = null;
let filasBaseDonaciones = [];
let filasFiltradasDonaciones = [];

function abrirModal() {
    modal.style.display = "flex";
    form.reset();
    donacionOriginal = null;
    if (accionDonacionInput) accionDonacionInput.value = "registrar";
    if (idDonacionInput) idDonacionInput.value = "";
    if (motivoEdicionInput) motivoEdicionInput.value = "";
    document.getElementById("tituloModal").innerText = "Registrar Donacion";
    if (btnGuardarDonacion) btnGuardarDonacion.textContent = "Registrar donacion";
    desbloquearCamposEdicion();
    const cargas = Promise.all([cargarActividades(), cargarItemsInventario()]);
    actualizarCamposInventario();
    return cargas;
}

function cerrarModal() {
    modal.style.display = "none";
}

async function cargarActividades() {
    try {
        const resp = await fetch("donaciones?accion=actividades");
        const actividades = await resp.json();
        const select = document.getElementById("actividad");
        select.innerHTML = '<option value="">Seleccione actividad</option>';
        actividades.forEach((act) => {
            const option = document.createElement("option");
            option.value = act.idActividad;
            option.textContent = act.nombre;
            select.appendChild(option);
        });
    } catch (error) {
        console.error("Error al cargar actividades:", error);
    }
}

async function cargarItemsInventario() {
    if (!idItemSelect) {
        return;
    }
    try {
        const resp = await fetch("inventario?accion=listar");
        const items = await resp.json();
        idItemSelect.innerHTML = '<option value="">Seleccione item existente</option>';
        const activos = (items || []).filter((item) => String(item.estado || "").toUpperCase() === "ACTIVO");
        activos.forEach((item) => {
            const option = document.createElement("option");
            option.value = item.idItem;
            option.textContent = `${item.nombre} (${item.categoria} - ${item.unidadMedida})`;
            idItemSelect.appendChild(option);
        });

        // Si no hay items activos, deshabilitar la opción "En especie" y mostrar aviso
        const tipoEspecieOpt = document.querySelector('#tipoDonacion option[value="2"]');
        const noItemsNotice = document.getElementById('noItemsNotice');
        if (activos.length === 0) {
            if (tipoEspecieOpt) {
                tipoEspecieOpt.disabled = true;
                tipoEspecieOpt.title = 'No hay ítems en el catálogo. Crea el ítem desde Inventario.';
            }
            if (noItemsNotice) noItemsNotice.style.display = 'block';
        } else {
            if (tipoEspecieOpt) {
                tipoEspecieOpt.disabled = false;
                tipoEspecieOpt.title = '';
            }
            if (noItemsNotice) noItemsNotice.style.display = 'none';
        }
    } catch (error) {
        console.error("Error al cargar items de inventario:", error);
    }
}

function onTipoDonacionChange() {
    actualizarCamposInventario();
}

function actualizarCamposInventario() {
    const esObjeto = tipoDonacionSelect && tipoDonacionSelect.value === "2";
    if (seccionEspecie) {
        seccionEspecie.style.display = esObjeto ? "block" : "none";
    }
    if (labelCantidad) {
        labelCantidad.textContent = esObjeto ? "Cantidad a ingresar *" : "Monto (S/) *";
    }
    if (btnGuardarDonacion) {
        btnGuardarDonacion.textContent = esObjeto
            ? "Registrar y actualizar inventario"
            : "Registrar donacion";
    }
    actualizarModoItem();
    actualizarDonante();
}

function actualizarModoItem() {
    const esObjeto = tipoDonacionSelect && tipoDonacionSelect.value === "2";
    const crearNuevo = crearNuevoItemCheck && crearNuevoItemCheck.checked;

    if (!esObjeto) {
        if (idItemSelect) {
            idItemSelect.required = false;
            idItemSelect.disabled = false;
            idItemSelect.value = "";
        }
        if (crearNuevoItemCheck) {
            crearNuevoItemCheck.checked = false;
        }
        if (nuevoItemFields) {
            nuevoItemFields.style.display = "none";
        }
        setRequiredNuevoItem(false);
        limpiarNuevoItem();
        return;
    }

    if (idItemSelect) {
        idItemSelect.required = !crearNuevo;
        idItemSelect.disabled = crearNuevo;
        if (crearNuevo) {
            idItemSelect.value = "";
        }
    }
    if (nuevoItemFields) {
        nuevoItemFields.style.display = crearNuevo ? "grid" : "none";
    }
    setRequiredNuevoItem(crearNuevo);
    if (!crearNuevo) {
        limpiarNuevoItem();
    }
}

function setRequiredNuevoItem(required) {
    ["itemNombre", "itemCategoria", "itemUnidadMedida"].forEach((id) => {
        const input = document.getElementById(id);
        if (input) {
            input.required = required;
        }
    });
    if (itemCategoriaOtro) {
        itemCategoriaOtro.required = required && itemCategoriaSelect?.value === "__OTRO__";
    }
    if (itemUnidadOtro) {
        itemUnidadOtro.required = required && itemUnidadSelect?.value === "__OTRO__";
    }
}

function limpiarNuevoItem() {
    ["itemNombre", "itemCategoria", "itemUnidadMedida", "itemCategoriaOtro", "itemUnidadMedidaOtro"].forEach((id) => {
        const input = document.getElementById(id);
        if (input) {
            input.value = "";
        }
    });
    if (itemCategoriaValor) {
        itemCategoriaValor.value = "";
    }
    if (itemUnidadValor) {
        itemUnidadValor.value = "";
    }
    toggleOtroCategoria();
    toggleOtraUnidad();
    const min = document.getElementById("itemStockMinimo");
    if (min) {
        min.value = "0";
    }
}

function toggleOtroCategoria() {
    const mostrarOtro = itemCategoriaSelect && itemCategoriaSelect.value === "__OTRO__";
    if (itemCategoriaOtro) {
        itemCategoriaOtro.style.display = mostrarOtro ? "block" : "none";
        itemCategoriaOtro.required = (crearNuevoItemCheck?.checked === true) && mostrarOtro;
        if (!mostrarOtro) {
            itemCategoriaOtro.value = "";
        }
    }
}

function toggleOtraUnidad() {
    const mostrarOtro = itemUnidadSelect && itemUnidadSelect.value === "__OTRO__";
    if (itemUnidadOtro) {
        itemUnidadOtro.style.display = mostrarOtro ? "block" : "none";
        itemUnidadOtro.required = (crearNuevoItemCheck?.checked === true) && mostrarOtro;
        if (!mostrarOtro) {
            itemUnidadOtro.value = "";
        }
    }
}

function normalizarCamposNuevoItemAntesDeEnviar() {
    if (itemCategoriaValor) {
        const categoriaFinal = itemCategoriaSelect?.value === "__OTRO__"
            ? (itemCategoriaOtro?.value || "").trim().toUpperCase()
            : (itemCategoriaSelect?.value || "").trim().toUpperCase();
        itemCategoriaValor.value = categoriaFinal;
    }
    if (itemUnidadValor) {
        const unidadFinal = itemUnidadSelect?.value === "__OTRO__"
            ? (itemUnidadOtro?.value || "").trim().toLowerCase()
            : (itemUnidadSelect?.value || "").trim().toLowerCase();
        itemUnidadValor.value = unidadFinal;
    }
}

async function editarDonacion(idDonacion) {
    try {
        const resp = await fetch(`donaciones?accion=obtener&id=${idDonacion}`);
        const data = await resp.json();
        if (!data || data.ok === false) {
            alert(data?.message || "No se pudo cargar la donacion");
            return;
        }

        donacionOriginal = data;
        await abrirModal();
        document.getElementById("tituloModal").innerText = "Editar Donacion";
        if (accionDonacionInput) accionDonacionInput.value = "editar";
        if (idDonacionInput) idDonacionInput.value = data.idDonacion || "";

        document.getElementById("tipoDonacion").value = String(data.idTipoDonacion || "");
        document.getElementById("cantidad").value = data.cantidad ?? "";
        document.getElementById("descripcion").value = data.descripcion || "";
        document.getElementById("actividad").value = String(data.idActividad || "");
        if (donacionAnonimaCheck) {
            donacionAnonimaCheck.checked = data.donacionAnonima === true;
        }
        document.getElementById("tipoDonante").value = (data.tipoDonante || "PERSONA").toUpperCase();
        const identEl = document.getElementById("dniDonante");
        const tipoDon = (data.tipoDonante || "PERSONA").toUpperCase();
        if (identEl) {
            identEl.value = (tipoDon === 'PERSONA') ? (data.dniDonante || '') : (data.rucDonante || '');
            // name will be ajusted by actualizarDonante()
        }
        document.getElementById("nombreDonante").value = data.nombreDonante || "";
        document.getElementById("correoDonante").value = data.correoDonante || "";
        document.getElementById("telefonoDonante").value = data.telefonoDonante || "";

        if (data.idItem) {
            idItemSelect.value = String(data.idItem);
        }

        actualizarCamposInventario();
        bloquearCamposSegunTipo(data.idTipoDonacion);
        if (btnGuardarDonacion) btnGuardarDonacion.textContent = "Guardar cambios";
    } catch (error) {
        console.error("Error cargando donacion para editar:", error);
        alert("No se pudo abrir la donacion para editar");
    }
}

function actualizarDonante() {
    const anonima = donacionAnonimaCheck && donacionAnonimaCheck.checked;
    if (donanteFields) {
        donanteFields.style.display = anonima ? "none" : "grid";
    }

    const nombreDonante = document.getElementById("nombreDonante");
    const tipoDonante = document.getElementById("tipoDonante");
    const correo = document.getElementById("correoDonante");
    const telefono = document.getElementById("telefonoDonante");
    const identEl = document.getElementById("dniDonante");
    const labelIdent = document.getElementById("labelIdent");

    // Nombre / Razón social: obligatorio para Persona y Empresa/Grupo cuando no es anónima
    if (nombreDonante) {
        const tipoActual = (tipoDonante ? (tipoDonante.value || "PERSONA") : "PERSONA").toUpperCase();
        const requiereNombre = !anonima && (tipoActual === "PERSONA" || tipoActual === "EMPRESA" || tipoActual === "GRUPO");
        nombreDonante.required = requiereNombre;
        if (anonima) {
            nombreDonante.value = "";
        }
        // actualizar label y placeholder según tipo
        const labelNombre = document.getElementById("labelNombreDonante");
        if (labelNombre) {
            if (tipoActual === "PERSONA") {
                labelNombre.textContent = "Nombre del donante *";
                nombreDonante.placeholder = "Nombres y apellidos";
            } else {
                labelNombre.textContent = "Razón social del donante *";
                nombreDonante.placeholder = "Razón social";
            }
        }
    }

    if (tipoDonante) {
        tipoDonante.required = !anonima;
    }

    // Campo identificador (DNI <-> RUC) — usamos el mismo input `dniDonante` y cambiamos label/name/placeholder
    const tipoVal = (tipoDonante ? (tipoDonante.value || "PERSONA") : "PERSONA").toUpperCase();
    if (identEl && labelIdent) {
        if (anonima) {
            // ocultar
            identEl.style.display = "none";
            identEl.required = false;
            identEl.value = "";
            labelIdent.style.display = "none";
            identEl.name = "";
        } else if (tipoVal === "PERSONA") {
            labelIdent.textContent = "DNI";
            labelIdent.style.display = "block";
            identEl.style.display = "block";
            identEl.placeholder = "Requerido para Persona";
            identEl.required = true;
            identEl.name = "dniDonante";
        } else {
            labelIdent.textContent = "RUC";
            labelIdent.style.display = "block";
            identEl.style.display = "block";
            identEl.placeholder = "Requerido para Empresa/Grupo";
            identEl.required = true;
            identEl.name = "rucDonante";
        }

        // Si ya hay un identificador pero el nombre está vacío, intentar autocompletar (DNI->persona, RUC->empresa)
        const nombreInput = document.getElementById("nombreDonante");
        if (identEl && nombreInput && !nombreInput.value) {
            const valIdent = (identEl.value || "").trim();
            if ((tipoVal === "PERSONA" && valIdent.length === 8) || ((tipoVal === "EMPRESA" || tipoVal === "GRUPO") && valIdent.length === 11)) {
                debouncedFetchIdent();
            }
        }
    }

    // Contactos: no forzamos ambos, validación en submit exige al menos uno (correo o teléfono)
    if (correo) {
        if (anonima) correo.value = "";
    }
    if (telefono) {
        if (anonima) telefono.value = "";
    }
}

async function anularDonacion(idDonacion) {
    const motivo = prompt("Motivo de anulacion (opcional):", "Anulacion manual");
    if (motivo === null) {
        return;
    }

    if (!confirm("Se anulara la donacion y, si fue en especie, se revertira su stock. ¿Continuar?")) {
        return;
    }

    const params = new URLSearchParams();
    params.append("accion", "anular");
    params.append("idDonacion", idDonacion);
    params.append("motivo", motivo || "Anulacion manual");

    try {
        const resp = await fetch("donaciones", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: params.toString()
        });
        const result = await resp.json();
        if (result.ok) {
            window.location.reload();
        } else {
            alert(result.message || "No se pudo anular la donacion");
        }
    } catch (error) {
        console.error("Error anulando donacion:", error);
        alert("Error al anular la donacion");
    }
}

// Cambiar estado (ej. Aprobar -> ACTIVO)
async function cambiarEstadoDonacion(idDonacion, nuevoEstado) {
    if (!confirm(`¿Cambiar estado de la donación #${idDonacion} a ${nuevoEstado}?`)) return;
    try {
        const params = new URLSearchParams();
        params.append('accion', 'cambiar_estado');
        params.append('idDonacion', idDonacion);
        params.append('estado', nuevoEstado);

        const resp = await fetch('donaciones', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: params.toString()
        });
        const text = await resp.text();
        let obj = {};
        try { obj = JSON.parse(text); } catch(e) { obj = { ok: false, message: text }; }
        if (obj.ok) {
            alert(obj.message || 'Estado actualizado');
            location.reload();
        } else {
            alert('Error: ' + (obj.message || 'No se pudo actualizar el estado'));
        }
    } catch (err) {
        console.error(err);
        alert('Error al cambiar el estado de la donación');
    }
}

function bloquearCamposSegunTipo(idTipo) {
    const esDinero = Number(idTipo) === 1;
    if (!esDinero) {
        const cantidad = document.getElementById("cantidad");
        if (cantidad) {
            cantidad.readOnly = true;
            cantidad.title = "Para donaciones en especie, la cantidad no se edita desde este flujo.";
        }
        if (tipoDonacionSelect) {
            tipoDonacionSelect.dataset.locked = "1";
            tipoDonacionSelect.dataset.original = String(idTipo);
        }
    }
}

function desbloquearCamposEdicion() {
    const cantidad = document.getElementById("cantidad");
    if (cantidad) {
        cantidad.readOnly = false;
        cantidad.title = "";
    }
    if (tipoDonacionSelect) {
        tipoDonacionSelect.dataset.locked = "0";
        tipoDonacionSelect.dataset.original = "";
    }
}

function inicializarPaginacionDonaciones() {
    const tbody = document.getElementById("tbodyDonaciones");
    if (!tbody) {
        return;
    }
    filasBaseDonaciones = Array.from(tbody.querySelectorAll("tr")).filter((tr) => !tr.querySelector(".no-data"));
    filasFiltradasDonaciones = [...filasBaseDonaciones];
    paginaActual = 1;
    renderPaginacionDonaciones();
}

function renderPaginacionDonaciones() {
    const tbody = document.getElementById("tbodyDonaciones");
    const contenedor = document.getElementById("donacionesPaginacion");
    const btnAnterior = document.getElementById("btnPaginaAnterior");
    const btnSiguiente = document.getElementById("btnPaginaSiguiente");
    const texto = document.getElementById("textoPaginacionDonaciones");
    if (!tbody || !contenedor || !btnAnterior || !btnSiguiente || !texto) return;

    const filaNoResultadosExistente = document.getElementById("filaNoResultadosDonaciones");
    if (filaNoResultadosExistente) {
        filaNoResultadosExistente.remove();
    }

    if (filasFiltradasDonaciones.length === 0) {
        filasBaseDonaciones.forEach((fila) => {
            fila.style.display = "none";
        });
        contenedor.style.display = "none";
        tbody.insertAdjacentHTML("beforeend", '<tr id="filaNoResultadosDonaciones"><td colspan="8" class="no-data">No hay donaciones que coincidan con la busqueda</td></tr>');
        return;
    }

    totalPaginas = Math.max(1, Math.ceil(filasFiltradasDonaciones.length / PAGINA_TAMANO));
    if (paginaActual > totalPaginas) {
        paginaActual = totalPaginas;
    }

    const inicio = (paginaActual - 1) * PAGINA_TAMANO;
    const fin = inicio + PAGINA_TAMANO;
    filasBaseDonaciones.forEach((fila) => {
        fila.style.display = "none";
    });
    filasFiltradasDonaciones.forEach((fila, idx) => {
        fila.style.display = idx >= inicio && idx < fin ? "" : "none";
    });

    texto.textContent = `Pagina ${paginaActual} de ${totalPaginas}`;
    contenedor.style.display = totalPaginas > 1 ? "flex" : "none";
    btnAnterior.disabled = paginaActual === 1;
    btnSiguiente.disabled = paginaActual === totalPaginas;
}

function aplicarFiltroDonaciones() {
    const q = (buscarDonacionesInput?.value || "").trim().toLowerCase();
    filasFiltradasDonaciones = filasBaseDonaciones.filter((fila) => {
        if (!q) return true;
        return (fila.textContent || "").toLowerCase().includes(q);
    });
    paginaActual = 1;
    renderPaginacionDonaciones();
}

function configurarEventosPaginacionDonaciones() {
    const btnAnterior = document.getElementById("btnPaginaAnterior");
    const btnSiguiente = document.getElementById("btnPaginaSiguiente");
    if (!btnAnterior || !btnSiguiente) return;

    btnAnterior.addEventListener("click", () => {
        if (paginaActual > 1) {
            paginaActual -= 1;
            renderPaginacionDonaciones();
        }
    });
    btnSiguiente.addEventListener("click", () => {
        if (paginaActual < totalPaginas) {
            paginaActual += 1;
            renderPaginacionDonaciones();
        }
    });
}

if (tipoDonacionSelect) {
    tipoDonacionSelect.addEventListener("change", () => {
        if (tipoDonacionSelect.dataset.locked === "1") {
            tipoDonacionSelect.value = tipoDonacionSelect.dataset.original || "";
            alert("No se puede cambiar el tipo de donacion en modo edicion.");
            return;
        }
        actualizarCamposInventario();
    });
}
if (crearNuevoItemCheck) {
    crearNuevoItemCheck.addEventListener("change", actualizarModoItem);
}
if (itemCategoriaSelect) {
    itemCategoriaSelect.addEventListener("change", toggleOtroCategoria);
}
if (itemUnidadSelect) {
    itemUnidadSelect.addEventListener("change", toggleOtraUnidad);
}
if (form) {
    form.addEventListener("submit", (e) => {
        // Normalizar (si hubiera campos de nuevo item - mantenemos por compatibilidad)
        normalizarCamposNuevoItemAntesDeEnviar();

        // Validación cliente: donación en especie requiere seleccionar un item existente
        if (tipoDonacionSelect && tipoDonacionSelect.value === "2") {
            if (!idItemSelect || !idItemSelect.value) {
                e.preventDefault();
                alert('Para donaciones en especie debes seleccionar un ítem existente en el catálogo.');
                return;
            }
        }

        // En edición pedir motivo (comportamiento existente)
        if (accionDonacionInput && accionDonacionInput.value === "editar" && motivoEdicionInput) {
            const motivo = prompt("Motivo de edicion (opcional):", "Actualizacion de donacion");
            if (motivo !== null) {
                motivoEdicionInput.value = (motivo || "Actualizacion de donacion").trim();
            } else {
                motivoEdicionInput.value = "Actualizacion de donacion";
            }
        }
    });
}
if (donacionAnonimaCheck) {
    donacionAnonimaCheck.addEventListener("change", actualizarDonante);
}

document.addEventListener("DOMContentLoaded", () => {
    actualizarCamposInventario();
    toggleOtroCategoria();
    toggleOtraUnidad();
    actualizarDonante();
    configurarEventosPaginacionDonaciones();
    inicializarPaginacionDonaciones();
    if (buscarDonacionesInput) {
        buscarDonacionesInput.addEventListener("input", aplicarFiltroDonaciones);
    }
});
