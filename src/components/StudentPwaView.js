import { createExerciseCardHTML } from './ExerciseCard.js';

/**
 * PWA Exclusiva en modo lectura/registro para el Alumno
 */
export function renderStudentPwaView(student = {}, activeWeekParam = 1, activeDayParam = 1) {
    if (!student || !student.id) {
        return `
        <div class="p-6 text-center text-slate-400 text-xs font-semibold">
            No se encontró información para este token de acceso.
        </div>`;
    }

    const visibility = student.visibilitySettings || {};
    const routine = student.routine || {};
    const totalWeeks = student.totalWeeks || student.mesociclo?.numeroSemanas || 4;

    // 1. FICHA PERSONAL FILTRADA POR VISIBILIDAD
    const antropo = student.datosAntropometricos || {};
    const hasAntropo = visibility.antropometria !== false && (antropo.peso || antropo.altura || antropo.grasa);
    const hasLesiones = visibility.lesiones !== false && student.historialLesiones;
    const hasEvaluacion = visibility.evaluacion !== false && student.evaluacionInicial;

    const fichaSectionHTML = (hasAntropo || hasLesiones || hasEvaluacion) ? `
    <section class="bg-slate-900/90 rounded-2xl p-4 border border-amber-500/30 shadow-xl space-y-3">
        <h3 class="text-xs font-black text-amber-400 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-800 pb-2">
            <i data-feather="user" class="w-4 h-4 text-amber-400"></i> Mi Ficha Personal
        </h3>
        ${hasAntropo ? `
        <div class="grid grid-cols-3 gap-2 text-center text-xs bg-slate-950 p-2.5 rounded-xl border border-slate-800">
            <div><span class="text-[9px] text-slate-400 block uppercase">Peso</span><strong class="text-emerald-400 font-bold">${antropo.peso || '-'} kg</strong></div>
            <div><span class="text-[9px] text-slate-400 block uppercase">Altura</span><strong class="text-sky-400 font-bold">${antropo.altura || '-'} cm</strong></div>
            <div><span class="text-[9px] text-slate-400 block uppercase">Grasa</span><strong class="text-amber-400 font-bold">${antropo.grasa || '-'} %</strong></div>
        </div>` : ''}
        ${hasLesiones ? `
        <div class="bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-xs">
            <span class="text-[10px] font-bold text-rose-400 uppercase block mb-1">Observaciones / Lesiones</span>
            <p class="text-slate-300 leading-snug">${student.historialLesiones}</p>
        </div>` : ''}
        ${hasEvaluacion ? `
        <div class="bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-xs">
            <span class="text-[10px] font-bold text-amber-400 uppercase block mb-1">Evaluación Inicial</span>
            <p class="text-slate-300 leading-snug">${student.evaluacionInicial}</p>
        </div>` : ''}
    </section>` : '';

    // 2. DETERMINAR SEMANAS Y DÍAS PUBLICADOS
    const availableWeeks = [];
    for (let w = 1; w <= totalWeeks; w++) {
        if (visibility[`semana_${w}`] !== false) {
            availableWeeks.push(w);
        }
    }

    let currentWeek = activeWeekParam;
    if (availableWeeks.length > 0 && !availableWeeks.includes(currentWeek)) {
        currentWeek = availableWeeks[0];
    }

    let currentDay = activeDayParam;

    // DÍAS ASIGNADOS ESPECÍFICOS DE LA SEMANA
    const weekMicro = (student.microcicloByWeek && student.microcicloByWeek[currentWeek]) || {};
    const weekDays = (Array.isArray(weekMicro.diasAsignados) && weekMicro.diasAsignados.length > 0)
        ? weekMicro.diasAsignados
        : (student.microciclo?.diasAsignados || ['Lunes', 'Miércoles', 'Viernes']);

    // Ejercicios filtrados strictly por visibilidad
    const rawExercises = (routine[currentWeek] && routine[currentWeek][currentDay]) || [];
    const visibleExercises = rawExercises.filter(ex => ex.visible !== false);

    let exercisesHTML = '';
    if (visibleExercises.length === 0) {
        exercisesHTML = `
        <div class="bg-slate-900 border border-dashed border-slate-800 rounded-2xl p-6 text-center text-slate-400 space-y-1">
            <i data-feather="calendar" class="w-8 h-8 text-amber-400 mx-auto mb-2"></i>
            <p class="text-xs font-semibold">Sin ejercicios programados o visibles para este día.</p>
        </div>`;
    } else {
        // 🟢 MAPEO DE EJERCICIOS CON INSERCIÓN GARANTIZADA DE CARGA REAL
        exercisesHTML = visibleExercises.map(ex => {
            const baseCard = createExerciseCardHTML(ex, false);
            const realCarga = ex.cargaReal || '';
            const exId = String(ex.id || '');

            // Bloque interactivo para que el alumno registre su carga
            const inputCargaHTML = `
            <div class="mt-3 pt-3 border-t border-slate-800/80 bg-slate-950/80 p-3 rounded-xl space-y-2">
                <div class="flex justify-between items-center">
                    <span class="text-[10px] font-black text-emerald-400 uppercase flex items-center gap-1">
                        <i data-feather="edit-3" class="w-3 h-3 text-emerald-400"></i> Registrar mi Carga Real
                    </span>
                    <span class="text-[9px] text-slate-400 italic">Prescrito: ${ex.cargaKg || ex.porcentajeRM || '0'} Kg</span>
                </div>
                <div class="flex gap-2">
                    <input type="text" id="pwa-carga-input-${exId}" value="${realCarga}" placeholder="Ej: 85 Kg" class="w-full bg-slate-900 border border-emerald-500/50 rounded-xl p-2 text-xs text-emerald-300 font-bold focus:outline-none focus:border-emerald-400">
                    <button onclick="window.updatePwaCargaReal('${student.accessToken}', ${currentWeek}, ${currentDay}, '${exId}', document.getElementById('pwa-carga-input-${exId}').value)" class="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs px-3.5 py-2 rounded-xl shadow-lg transition active:scale-95 shrink-0 cursor-pointer flex items-center gap-1">
                        <i data-feather="check" class="w-3.5 h-3.5"></i> Guardar
                    </button>
                </div>
            </div>`;

            // Inserción segura dentro de la tarjeta antes del cierre del contenedor principal
            const lastDivIdx = baseCard.lastIndexOf('</div>');
            const targetIdx = baseCard.lastIndexOf('</div>', lastDivIdx - 1);
            
            if (targetIdx !== -1) {
                return baseCard.slice(0, targetIdx) + inputCargaHTML + baseCard.slice(targetIdx);
            }
            return baseCard + inputCargaHTML;
        }).join('');

    }

    return `
    <div class="space-y-4">
        <!-- HEADER PWA ALUMNO -->
        <header class="bg-slate-900/90 rounded-2xl p-4 border border-amber-500/40 shadow-2xl flex justify-between items-center">
            <div class="flex items-center gap-3">
                <div class="h-10 w-10 rounded-xl overflow-hidden shadow border border-amber-400 bg-slate-950 flex items-center justify-center">
                    <img src="/imagenes/FC-MARCA.png" alt="FC" class="h-full w-full object-cover" onerror="this.onerror=null; this.src='/logo.png';">
                </div>
                <div>
                    <h1 class="text-xs font-black text-amber-400 uppercase tracking-wider">FC Training</h1>
                    <span class="text-sm font-bold text-white block">${student.firstname || ''} ${student.lastname || ''}</span>
                </div>
            </div>
            <span class="bg-emerald-500/20 text-emerald-300 text-[10px] font-black px-2.5 py-1 rounded-full border border-emerald-500/40 uppercase">
                🟢 Plan Activo
            </span>
        </header>

        <!-- FICHA PERSONAL VISIBLE -->
        ${fichaSectionHTML}

        <!-- CRONOGRAMA DE RUTINA VISIBLE -->
        <section class="bg-slate-900/90 rounded-2xl p-4 border border-slate-800 shadow-xl space-y-3">
            <h3 class="text-xs font-black text-sky-400 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-800 pb-2">
                <i data-feather="activity" class="w-4 h-4 text-sky-400"></i> Mi Rutina de Entrenamiento
            </h3>

            <!-- SELECTOR DE SEMANAS PUBLICADAS -->
            <div class="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                ${availableWeeks.map(w => `
                <button onclick="window.selectStudentPwaWeek(${w})" class="px-3.5 py-1.5 rounded-xl text-xs font-black transition ${w === currentWeek ? 'bg-amber-500 text-slate-950 shadow-md' : 'bg-slate-950 text-slate-400 border border-slate-800'}">
                    Semana ${w}
                </button>
                `).join('')}
            </div>

            <!-- SELECTOR DE DÍAS PUBLICADOS -->
            <div class="flex gap-1 overflow-x-auto pb-1 no-scrollbar pt-1">
                ${weekDays.map((diaNombre, idx) => {
                    const d = idx + 1;
                    const isDayVis = visibility[`semana_${currentWeek}_dia_${d}`] !== false;
                    if (!isDayVis) return '';
                    return `
                    <button onclick="window.selectStudentPwaDay(${d})" class="px-3 py-1 rounded-xl text-[11px] font-black transition ${d === currentDay ? 'bg-sky-500 text-slate-950 shadow-md' : 'bg-slate-950 text-slate-400 border border-slate-800'}">
                        ${diaNombre}
                    </button>`;
                }).join('')}
            </div>
        </section>

        <!-- LISTADO DE EJERCICIOS VISIBLES -->
        <div id="student-pwa-exercise-list" class="space-y-3">
            ${exercisesHTML}
        </div>
    </div>`;
}