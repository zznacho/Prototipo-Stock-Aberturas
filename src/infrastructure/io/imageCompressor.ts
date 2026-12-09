export interface OpcionesCompresionImagen {
  maxLadoPx?: number;
  calidad?: number;
  formato?: 'image/jpeg' | 'image/webp';
}

/**
 * Lee un File de imagen y devuelve un DataURL comprimido para consulta visual en mostrador.
 */
export async function comprimirImagenParaMostrador(
  archivo: File,
  opciones: OpcionesCompresionImagen = {}
): Promise<string> {
  if (!archivo.type.startsWith('image/')) {
    throw new Error('El archivo seleccionado no es una imagen válida.');
  }

  const maxLadoPx = opciones.maxLadoPx ?? 800;
  const calidad = opciones.calidad ?? 0.75;
  const formato = opciones.formato ?? 'image/jpeg';

  const dataUrlOriginal = await leerArchivoComoDataUrl(archivo);
  const imagen = await cargarImagen(dataUrlOriginal);

  let { width, height } = imagen;
  if (width > maxLadoPx || height > maxLadoPx) {
    if (width >= height) {
      height = Math.round((height * maxLadoPx) / width);
      width = maxLadoPx;
    } else {
      width = Math.round((width * maxLadoPx) / height);
      height = maxLadoPx;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el contexto 2D para comprimir la imagen.');
  }

  ctx.drawImage(imagen, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL(formato, calidad);
}

function leerArchivoComoDataUrl(archivo: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo leer el archivo de imagen.'));
      }
    };
    reader.onerror = () => reject(new Error('Error al leer el archivo de imagen.'));
    reader.readAsDataURL(archivo);
  });
}

function cargarImagen(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo decodificar la imagen.'));
    img.src = src;
  });
}