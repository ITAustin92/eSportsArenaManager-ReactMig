import './Navegacion.css'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { menuPorRol } from '../../logica/acceso.js'
import { NOMBRE_ROL } from '../../logica/estados.js'
import { obtenerUsuario } from '../../servicios/equipos.js'
import useCarga from '../../hooks/useCarga'
import useAuth from '../auth/useAuth'

const iconosRuta = {
	'/': 'inicio',
	'/torneos': 'torneos',
	'/inscripcion': 'inscripcion',
	'/equipos': 'equipos',
	'/admin': 'admin',
	'/gestion/torneos': 'torneos',
	'/gestion/inscripciones': 'inscripcion',
	'/login': 'entrar',
	'/registro': 'registro',
}

const trazos = {
	inicio: 'M3 11 12 3l9 8M5 10v10h5v-6h4v6h5V10',
	torneos: 'M8 3h8v5a4 4 0 0 1-8 0V3ZM8 5H4v2a4 4 0 0 0 4 4M16 5h4v2a4 4 0 0 1-4 4M12 12v9m-3 0h6',
	inscripcion:
		'M9 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3M9 4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3H9V4Zm0 10 2 2 4-4',
	equipos:
		'M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-5 9v-2a5 5 0 0 1 10 0v2M5 6a3 3 0 0 0 0 5m14-5a3 3 0 0 1 0 5M2 19v-2a4 4 0 0 1 3-4m17 6v-2a4 4 0 0 0-3-4',
	admin: 'M3 4h8v7H3zm10 0h8v4h-8zm0 6h8v10h-8zM3 13h8v7H3z',
	entrar: 'M14 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5M3 12h13m-5-5 5 5-5 5',
	registro:
		'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-6 9v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2m4-13v6m-3-3h6',
	salir: 'M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5m-1-8h12m-5-5 5 5-5 5',
}

function Icono({ tipo }) {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.65"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
		>
			<path d={trazos[tipo]} />
		</svg>
	)
}

function Enlace({ ruta, etiqueta }) {
	return (
		<NavLink className="navegacion-accion" to={ruta} end={ruta === '/'}>
			<Icono tipo={iconosRuta[ruta]} />
			<span>{etiqueta}</span>
		</NavLink>
	)
}

function Avatar({ usuario, foto }) {
	const iniciales = (usuario.nombre || usuario.username || '')
		.trim()
		.split(/\s+/)
		.slice(0, 2)
		.map((palabra) => palabra[0])
		.join('')
	return (
		<span className="navegacion-avatar" aria-hidden="true">
			{foto ? <img src={foto} alt="" /> : iniciales}
		</span>
	)
}

function EnlacePerfil({ usuario, identidad }) {
	const { datos } = useCarga(() => obtenerUsuario(usuario.userId), [usuario.userId])
	return (
		<NavLink className="navegacion-accion" to="/perfil" title={identidad}>
			<Avatar usuario={usuario} foto={datos?.avatar} />
			<span>Mi perfil</span>
		</NavLink>
	)
}

function Navegacion() {
	const { rol, usuario, cerrarSesion } = useAuth()
	const navegar = useNavigate()
	const menu = menuPorRol(rol)
	const identidad = usuario ? usuario.nombre + ' · ' + (NOMBRE_ROL[rol] ?? rol) : undefined

	const salir = () => {
		cerrarSesion()
		navegar('/login', { replace: true })
	}

	return (
		<nav className="navegacion" aria-label="Principal">
			<Link className="navegacion-marca" to="/" aria-label="eSports Arena Manager">
				<span aria-hidden="true">◆</span>
			</Link>
			<ul className="navegacion-enlaces">
				{menu
					.filter(({ ruta }) => ruta !== '/perfil')
					.map((item) => (
						<li key={item.ruta}>
							<Enlace {...item} />
						</li>
					))}
			</ul>
			<div className="navegacion-cuenta">
				{usuario ? (
					<>
						{rol === 'JUGADOR' ? (
							<EnlacePerfil usuario={usuario} identidad={identidad} />
						) : (
							<div
								className="navegacion-identidad"
								role="img"
								title={identidad}
								aria-label={identidad}
							>
								<Avatar usuario={usuario} />
							</div>
						)}
						<button className="navegacion-accion" type="button" onClick={salir}>
							<Icono tipo="salir" />
							<span>Cerrar sesión</span>
						</button>
					</>
				) : (
					<>
						<Enlace ruta="/registro" etiqueta="Crear cuenta" />
						<Enlace ruta="/login" etiqueta="Iniciar sesión" />
					</>
				)}
			</div>
		</nav>
	)
}

export default Navegacion
