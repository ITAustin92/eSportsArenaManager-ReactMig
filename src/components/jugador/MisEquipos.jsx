import { useState } from 'react'
import BadgeEstado from '../compartidos/BadgeEstado'
import Boton from '../compartidos/Boton'
import EstadoCarga from '../compartidos/EstadoCarga'
import MensajeError from '../compartidos/MensajeError'
import FormEquipo from './FormEquipo'
import useAuth from '../auth/useAuth'
import useCarga from '../../hooks/useCarga'
import { listarJuegosActivos } from '../../servicios/catalogo.js'
import {
	actualizarEquipo,
	crearEquipo,
	desactivarEquipo,
	eliminarEquipo,
	listarEquipos,
	salirDeEquipo,
	listarUsuarios,
} from '../../servicios/equipos.js'
import { ESTADOS_EQUIPO, etiqueta } from '../../logica/estados.js'

// El capitán gestiona el equipo. Cada integrante puede retirarse.
function MisEquipos() {
	const { usuario } = useAuth()
	const { datos, error, cargando, recargar } = useCarga(async () => {
		const [equipos, juegos, usuarios] = await Promise.all([
			listarEquipos(),
			listarJuegosActivos(),
			listarUsuarios(),
		])
		return {
			equipos: equipos.filter(
				(equipo) =>
					equipo.capitanId === usuario.userId ||
					equipo.miembros.some((m) => m.usuarioId === usuario.userId),
			),
			juegos,
			usuarios,
		}
	}, [usuario.userId])
	const [editando, setEditando] = useState(null) // null | 'nuevo' | equipo
	const [aviso, setAviso] = useState('')
	const [errorAccion, setErrorAccion] = useState('')

	const guardar = async (cuerpo) => {
		if (editando === 'nuevo') {
			await crearEquipo(cuerpo)
			setAviso('Equipo creado.')
		} else {
			await actualizarEquipo(editando.equipoId, { ...cuerpo, expectedRevision: editando.revision })
			setAviso('Equipo actualizado.')
		}
		setEditando(null)
		recargar()
	}
	const desactivar = async (equipo) => {
		if (!window.confirm('¿Desactivar "' + equipo.nombre + '"? No podrá inscribirse en torneos.')) {
			return
		}
		setErrorAccion('')
		try {
			await desactivarEquipo(equipo.equipoId)
			setAviso('Equipo desactivado.')
			recargar()
		} catch (fallo) {
			setErrorAccion(fallo.message)
		}
	}
	const cambiarParticipacion = async (equipo, eliminar) => {
		const confirmacion = eliminar
			? '¿Eliminar el equipo? Se retirará del catálogo y conservará su historial.'
			: equipo.capitanId === usuario.userId
				? '¿Salir del equipo? Otro integrante asumirá la capitanía. Si eres el único, el equipo se retirará.'
				: '¿Salir del equipo?'
		if (!window.confirm(confirmacion)) return
		setErrorAccion('')
		try {
			const accion = eliminar ? eliminarEquipo : salirDeEquipo
			await accion(equipo.equipoId)
			setEditando(null)
			setAviso(eliminar ? 'Equipo eliminado.' : 'Saliste del equipo.')
			recargar()
		} catch (fallo) {
			setErrorAccion(fallo.message)
		}
	}
	const nombreJuego = (id) => datos?.juegos.find((j) => j.juegoId === id)?.nombre ?? 'Juego #' + id
	const nombreUsuario = (id) =>
		datos?.usuarios.find((u) => u.usuarioId === id)?.nickname ?? '#' + id

	return (
		<>
			<p className="sobretitulo">Rol jugador</p>
			<h1>Mis equipos</h1>
			{!usuario.userId ? (
				<MensajeError>Tu cuenta no tiene un perfil de jugador asociado.</MensajeError>
			) : (
				<EstadoCarga cargando={cargando} error={error} onReintentar={recargar}>
					{datos && (
						<>
							{aviso && <p role="status">{aviso}</p>}
							<MensajeError>{errorAccion}</MensajeError>
							{editando ? (
								<FormEquipo
									key={editando === 'nuevo' ? 'nuevo' : editando.equipoId}
									inicial={
										editando === 'nuevo'
											? null
											: {
													nombre: editando.nombre,
													photo: editando.photo,
													juegoPrincipalId: String(editando.juegoPrincipalId),
													estado: editando.estado === 'INACTIVO' ? 'INACTIVO' : 'ACTIVO',
													miembros: editando.miembros.map((m) => ({
														usuarioId: m.usuarioId,
														rolDentroEquipo: m.rolDentroEquipo,
													})),
												}
									}
									juegos={datos.juegos}
									usuarios={datos.usuarios}
									capitan={usuario}
									onGuardar={guardar}
									onCancelar={() => setEditando(null)}
								/>
							) : (
								<div className="acciones mb-4">
									<Boton
										onClick={() => {
											setAviso('')
											setEditando('nuevo')
										}}
									>
										Crear equipo
									</Boton>
								</div>
							)}
							{datos.equipos.length === 0 ? (
								<div className="panel">
									<p className="mb-0">Todavía no perteneces a ningún equipo.</p>
								</div>
							) : (
								<div className="row g-4">
									{datos.equipos.map((equipo) => (
										<article key={equipo.equipoId} className="col-12 col-md-6">
											<div className="panel h-100">
												<BadgeEstado estado={etiqueta(ESTADOS_EQUIPO, equipo.estado)} />
												<div className="d-flex align-items-center gap-3 mt-2 mb-2">
													{equipo.photo && (
														<img
															className="rounded-circle object-fit-cover"
															src={equipo.photo}
															alt={'Foto de ' + equipo.nombre}
															width="64"
															height="64"
														/>
													)}
													<h2 className="mb-0">{equipo.nombre}</h2>
												</div>
												<p className="texto-secundario">{nombreJuego(equipo.juegoPrincipalId)}</p>
												<ul className="lista-etiquetas">
													{equipo.miembros.map((m) => (
														<li key={m.miembroId ?? m.usuarioId}>
															@{nombreUsuario(m.usuarioId)} · {m.rolDentroEquipo}
														</li>
													))}
												</ul>
												<div className="acciones">
													{equipo.capitanId === usuario.userId && (
														<>
															<Boton
																variante="secundario"
																onClick={() => {
																	setAviso('')
																	setEditando(equipo)
																}}
															>
																Editar
															</Boton>
															{equipo.estado !== 'INACTIVO' && (
																<Boton variante="secundario" onClick={() => desactivar(equipo)}>
																	Desactivar
																</Boton>
															)}
															<Boton
																variante="secundario"
																onClick={() => cambiarParticipacion(equipo, true)}
															>
																Eliminar equipo
															</Boton>
														</>
													)}
													<Boton
														variante="secundario"
														onClick={() => cambiarParticipacion(equipo, false)}
													>
														Salir del equipo
													</Boton>
												</div>
											</div>
										</article>
									))}
								</div>
							)}
						</>
					)}
				</EstadoCarga>
			)}
		</>
	)
}
export default MisEquipos
