import { Link } from "wouter";
import { Camera, Zap, Play, Package, Layers, Heart, Smartphone, Sparkles, Eye, Image as ImageIcon, Download, Calendar, FolderUp, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function MainMenu() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100">
      {/* Header */}
      <header className="bg-white border-b border-neutral-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="bg-primary p-2 rounded-lg mr-3">
                <Zap className="text-white" size={24} />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-secondary">MazeLab - Estudio de Fotos AI</h1>
                <p className="text-neutral-500 text-sm">Transformación profesional de imágenes con inteligencia artificial</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-secondary mb-4">Elige tu Flujo de Trabajo</h2>
          <p className="text-xl text-neutral-600 max-w-2xl mx-auto">
            Selecciona uno de nuestros flujos especializados de transformación AI para empezar con tus imágenes
          </p>
        </div>

        {/* Workflow Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-5xl mx-auto">
          
          {/* Primer Version */}
          <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-2 hover:border-primary">
            <Link href="/primer">
              <CardHeader className="text-center pb-4">
                <div className="bg-primary/10 p-4 rounded-full w-16 h-16 mx-auto mb-4 group-hover:bg-primary/20 transition-colors">
                  <Camera className="text-primary w-8 h-8" />
                </div>
                <CardTitle className="text-xl">Versión Básica</CardTitle>
                <CardDescription className="text-neutral-500">
                  Transformación AI de fotos para uso general con múltiples estilos y modelos
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                    Captura de cámara y subida de archivos
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                    Múltiples modelos AI (variantes Flux)
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                    Presets de estilo y prompts personalizados
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                    Comparación lado a lado
                  </div>
                </div>
                
                <Button className="w-full mt-6 group-hover:bg-primary group-hover:text-white transition-colors">
                  <Play className="mr-2" size={16} />
                  Iniciar Flujo Básico
                </Button>
              </CardContent>
            </Link>
          </Card>

          {/* Action Figure Mode */}
          <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-2 hover:border-orange-500">
            <Link href="/action-figure">
              <CardHeader className="text-center pb-4">
                <div className="bg-gradient-to-r from-orange-100 to-red-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 group-hover:from-orange-200 group-hover:to-red-200 transition-colors">
                  <div className="w-8 h-8 bg-gradient-to-r from-orange-500 to-red-500 rounded flex items-center justify-center">
                    <div className="w-4 h-4 bg-white rounded-sm"></div>
                  </div>
                </div>
                <CardTitle className="text-xl">Modo Figura de Acción</CardTitle>
                <CardDescription className="text-neutral-500">
                  Transforma personas en figuras de acción coleccionables con fondos chroma key
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-orange-500 rounded-full mr-2"></div>
                    Estilo figura de acción plastilina
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-orange-500 rounded-full mr-2"></div>
                    Aislamiento de fondo chroma key
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-orange-500 rounded-full mr-2"></div>
                    Estética de juguete coleccionable
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-orange-500 rounded-full mr-2"></div>
                    Salida lista para empaque
                  </div>
                </div>
                
                <Button className="w-full mt-6 bg-gradient-to-r from-orange-500 to-red-500 text-white group-hover:from-orange-600 group-hover:to-red-600 transition-colors">
                  <Play className="mr-2" size={16} />
                  Iniciar Modo Figura de Acción
                </Button>
              </CardContent>
            </Link>
          </Card>

          {/* Action Figure Enhanced Mode */}
          <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-2 hover:border-purple-500">
            <Link href="/action-figure-enhanced">
              <CardHeader className="text-center pb-4">
                <div className="bg-gradient-to-r from-purple-100 to-pink-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 group-hover:from-purple-200 group-hover:to-pink-200 transition-colors">
                  <Layers className="text-purple-500 w-8 h-8" />
                </div>
                <CardTitle className="text-xl">Figura de Acción Mejorada</CardTitle>
                <CardDescription className="text-neutral-500">
                  Creación avanzada de figuras de acción con integración de empaque personalizado
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-purple-500 rounded-full mr-2"></div>
                    Generación de figura de cuerpo completo
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-purple-500 rounded-full mr-2"></div>
                    Eliminación de fondo transparente
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-purple-500 rounded-full mr-2"></div>
                    Subida de diseño de caja personalizada
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-purple-500 rounded-full mr-2"></div>
                    Sistema de posicionamiento configurable
                  </div>
                </div>
                
                <Button className="w-full mt-6 bg-gradient-to-r from-purple-500 to-pink-500 text-white group-hover:from-purple-600 group-hover:to-pink-600 transition-colors">
                  <Play className="mr-2" size={16} />
                  Iniciar Modo Mejorado
                </Button>
              </CardContent>
            </Link>
          </Card>

          {/* Batch Composite Mode */}
          <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-2 hover:border-green-500">
            <Link href="/batch-composite">
              <CardHeader className="text-center pb-4">
                <div className="bg-gradient-to-r from-green-100 to-emerald-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 group-hover:from-green-200 group-hover:to-emerald-200 transition-colors">
                  <FolderUp className="text-green-500 w-8 h-8" />
                </div>
                <CardTitle className="text-xl">Batch Composite</CardTitle>
                <CardDescription className="text-neutral-500">
                  Procesa múltiples fotos automáticamente con empaque personalizado
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                    Subida múltiple de fotos
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                    Eliminación de fondo automática
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                    Compositing con diseño de caja
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                    Descarga masiva en ZIP
                  </div>
                </div>
                
                <Button className="w-full mt-6 bg-gradient-to-r from-green-500 to-emerald-500 text-white group-hover:from-green-600 group-hover:to-emerald-600 transition-colors">
                  <Play className="mr-2" size={16} />
                  Iniciar Batch
                </Button>
              </CardContent>
            </Link>
          </Card>

          {/* Labubu Style Mode */}
          <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-2 hover:border-pink-500">
            <Link href="/labubu-style">
              <CardHeader className="text-center pb-4">
                <div className="bg-gradient-to-r from-pink-100 to-rose-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 group-hover:from-pink-200 group-hover:to-rose-200 transition-colors">
                  <Heart className="text-pink-500 w-8 h-8" />
                </div>
                <CardTitle className="text-xl">Labubu Style</CardTitle>
                <CardDescription className="text-neutral-500">
                  Transform into adorable Labubu characters with signature cute features
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-pink-500 rounded-full mr-2"></div>
                    Simple pose-preserving transformation
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-pink-500 rounded-full mr-2"></div>
                    Full figure with packaging option
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-pink-500 rounded-full mr-2"></div>
                    Signature Labubu teeth and features
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-pink-500 rounded-full mr-2"></div>
                    Collectible character aesthetic
                  </div>
                </div>
                
                <Button className="w-full mt-6 bg-gradient-to-r from-pink-500 to-rose-500 text-white group-hover:from-pink-600 group-hover:to-rose-600 transition-colors">
                  <Play className="mr-2" size={16} />
                  Start Labubu Style
                </Button>
              </CardContent>
            </Link>
          </Card>

          {/* Iris Booth */}
          <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-2 hover:border-teal-500">
            <Link href="/iris-booth">
              <CardHeader className="text-center pb-4">
                <div className="bg-gradient-to-r from-teal-100 to-cyan-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 group-hover:from-teal-200 group-hover:to-cyan-200 transition-colors">
                  <Eye className="text-teal-500 w-8 h-8" />
                </div>
                <CardTitle className="text-xl">Iris Booth</CardTitle>
                <CardDescription className="text-neutral-500">
                  Composiciones artísticas de iris con marcos personalizados PNG y posicionamiento preciso
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-teal-500 rounded-full mr-2"></div>
                    Marco PNG con transparencia 1200x1800
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-teal-500 rounded-full mr-2"></div>
                    Posicionamiento X/Y y escala ajustable
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-teal-500 rounded-full mr-2"></div>
                    Vista previa en tiempo real
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-teal-500 rounded-full mr-2"></div>
                    Ajuste fino post-generación
                  </div>
                </div>
                
                <Button className="w-full mt-6 bg-gradient-to-r from-teal-500 to-cyan-500 text-white group-hover:from-teal-600 group-hover:to-cyan-600 transition-colors">
                  <Play className="mr-2" size={16} />
                  Iniciar Iris Booth
                </Button>
              </CardContent>
            </Link>
          </Card>

          {/* Iris Enhanced */}
          <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-2 hover:border-cyan-500">
            <Link href="/iris-enhanced">
              <CardHeader className="text-center pb-4">
                <div className="bg-gradient-to-r from-teal-100 to-cyan-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 group-hover:from-teal-200 group-hover:to-cyan-200 transition-colors">
                  <Eye className="text-cyan-500 w-8 h-8" />
                </div>
                <CardTitle className="text-xl">Iris Enhanced</CardTitle>
                <CardDescription className="text-neutral-500">
                  Sistema profesional de iris con UX mejorada para eventos y exposiciones
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-cyan-500 rounded-full mr-2"></div>
                    Interfaz con pestañas y flujo guiado
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-cyan-500 rounded-full mr-2"></div>
                    Vista previa en tiempo real mejorada
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-cyan-500 rounded-full mr-2"></div>
                    Seguimiento de progreso visual
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-cyan-500 rounded-full mr-2"></div>
                    Optimizado para flujo rápido en eventos
                  </div>
                </div>
                
                <Button className="w-full mt-6 bg-gradient-to-r from-cyan-500 to-teal-500 text-white group-hover:from-cyan-600 group-hover:to-teal-600 transition-colors">
                  <Play className="mr-2" size={16} />
                  Iniciar Modo Enhanced
                </Button>
              </CardContent>
            </Link>
          </Card>

          {/* Bravecto Version */}
          <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-2 hover:border-emerald-500">
            <Link href="/bravecto">
              <CardHeader className="text-center pb-4">
                <div className="bg-gradient-to-r from-emerald-100 to-green-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 group-hover:from-emerald-200 group-hover:to-green-200 transition-colors">
                  <Layers className="text-emerald-500 w-8 h-8" />
                </div>
                <CardTitle className="text-xl">Bravecto Version</CardTitle>
                <CardDescription className="text-neutral-500">
                  Generación múltiple con 6 prompts en paralelo para explorar diferentes estilos
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full mr-2"></div>
                    6 variaciones simultáneas
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full mr-2"></div>
                    Procesamiento en paralelo
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full mr-2"></div>
                    Prompts configurables
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full mr-2"></div>
                    Aspectos y niveles ajustables
                  </div>
                </div>
                
                <Button className="w-full mt-6 bg-gradient-to-r from-emerald-500 to-green-500 text-white group-hover:from-emerald-600 group-hover:to-green-600 transition-colors">
                  <Play className="mr-2" size={16} />
                  Iniciar Bravecto
                </Button>
              </CardContent>
            </Link>
          </Card>

          {/* Aidentiy */}
          <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-2 hover:border-blue-500">
            <Link href="/aidentiy">
              <CardHeader className="text-center pb-4">
                <div className="bg-gradient-to-r from-blue-100 to-purple-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 group-hover:from-blue-200 group-hover:to-purple-200 transition-colors">
                  <Sparkles className="text-blue-500 w-8 h-8" />
                </div>
                <CardTitle className="text-xl">Aidentiy</CardTitle>
                <CardDescription className="text-neutral-500">
                  Transformaciones profesionales con branding configurable y control de posicionamiento
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                    Prompts configurables (1-10+)
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                    Branding para descargas y shares
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                    Control X/Y/Size de posicionamiento
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                    Sincronización multi-dispositivo
                  </div>
                </div>
                
                <Button className="w-full mt-6 bg-gradient-to-r from-blue-500 to-purple-500 text-white group-hover:from-blue-600 group-hover:to-purple-600 transition-colors">
                  <Play className="mr-2" size={16} />
                  Iniciar Aidentiy
                </Button>
              </CardContent>
            </Link>
          </Card>

          {/* Form-Photo-Video */}
          <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-2 hover:border-fuchsia-500">
            <Link href="/form-photo-video">
              <CardHeader className="text-center pb-4">
                <div className="bg-gradient-to-r from-fuchsia-100 to-pink-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 group-hover:from-fuchsia-200 group-hover:to-pink-200 transition-colors">
                  <Video className="text-fuchsia-500 w-8 h-8" />
                </div>
                <CardTitle className="text-xl">Form-Photo-Video</CardTitle>
                <CardDescription className="text-neutral-500">
                  Formulario + foto + video: el usuario responde, se transforma su foto y se genera un video
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-fuchsia-500 rounded-full mr-2"></div>
                    Pregunta con 4 respuestas configurables
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-fuchsia-500 rounded-full mr-2"></div>
                    Prompts por respuesta (imagen + video)
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-fuchsia-500 rounded-full mr-2"></div>
                    Composite con fondo por respuesta
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-fuchsia-500 rounded-full mr-2"></div>
                    Generación de video con Kling AI
                  </div>
                </div>

                <Button className="w-full mt-6 bg-gradient-to-r from-fuchsia-500 to-pink-500 text-white group-hover:from-fuchsia-600 group-hover:to-pink-600 transition-colors">
                  <Play className="mr-2" size={16} />
                  Iniciar Form-Photo-Video
                </Button>
              </CardContent>
            </Link>
          </Card>

          {/* Event Experience */}
          <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-2 hover:border-orange-500">
            <Link href="/event-experience">
              <CardHeader className="text-center pb-4">
                <div className="bg-gradient-to-r from-orange-100 to-yellow-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 group-hover:from-orange-200 group-hover:to-yellow-200 transition-colors">
                  <Sparkles className="text-orange-500 w-8 h-8" />
                </div>
                <CardTitle className="text-xl">Experiencia Completa</CardTitle>
                <CardDescription className="text-neutral-500">
                  Interfaz completa en español con configuración personalizable para eventos
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-orange-500 rounded-full mr-2"></div>
                    Interfaz completamente configurable
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-orange-500 rounded-full mr-2"></div>
                    Flujo optimizado para eventos
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-orange-500 rounded-full mr-2"></div>
                    Textos en español
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-orange-500 rounded-full mr-2"></div>
                    Configuración de estilos personalizada
                  </div>
                </div>
                
                <Button className="w-full mt-6 bg-gradient-to-r from-orange-500 to-yellow-500 text-white group-hover:from-orange-600 group-hover:to-yellow-600 transition-colors">
                  <Play className="mr-2" size={16} />
                  Iniciar Experiencia
                </Button>
              </CardContent>
            </Link>
          </Card>

          {/* Event Experience Items */}
          <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-2 hover:border-amber-500">
            <Link href="/event-experience-items">
              <CardHeader className="text-center pb-4">
                <div className="bg-gradient-to-r from-amber-100 to-orange-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 group-hover:from-amber-200 group-hover:to-orange-200 transition-colors">
                  <Package className="text-amber-500 w-8 h-8" />
                </div>
                <CardTitle className="text-xl">Experiencia con Items</CardTitle>
                <CardDescription className="text-neutral-500">
                  Experiencia de evento con selección de items personalizables sobre la caja
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-amber-500 rounded-full mr-2"></div>
                    Selección de 4 items de hasta 8
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-amber-500 rounded-full mr-2"></div>
                    Items configurables con imágenes
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-amber-500 rounded-full mr-2"></div>
                    Posicionamiento personalizado
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-amber-500 rounded-full mr-2"></div>
                    Composición final con items en caja
                  </div>
                </div>
                
                <Button className="w-full mt-6 bg-gradient-to-r from-amber-500 to-orange-500 text-white group-hover:from-amber-600 group-hover:to-orange-600 transition-colors">
                  <Play className="mr-2" size={16} />
                  Iniciar con Items
                </Button>
              </CardContent>
            </Link>
          </Card>

          {/* Event Experience Items + Name */}
          <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-2 hover:border-yellow-500">
            <Link href="/event-experience-items-name">
              <CardHeader className="text-center pb-4">
                <div className="bg-gradient-to-r from-yellow-100 to-amber-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 group-hover:from-yellow-200 group-hover:to-amber-200 transition-colors">
                  <Package className="text-yellow-600 w-8 h-8" />
                </div>
                <CardTitle className="text-xl">Experiencia con Nombre</CardTitle>
                <CardDescription className="text-neutral-500">
                  Experiencia de evento con nombre del participante auto-escalado en el diseño
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-yellow-500 rounded-full mr-2"></div>
                    Captura nombre del participante
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-yellow-500 rounded-full mr-2"></div>
                    Texto auto-escalado (nombre corto = grande)
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-yellow-500 rounded-full mr-2"></div>
                    Posición y tamaño configurable
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-yellow-500 rounded-full mr-2"></div>
                    Incluye items y composición final
                  </div>
                </div>
                
                <Button className="w-full mt-6 bg-gradient-to-r from-yellow-500 to-amber-500 text-white group-hover:from-yellow-600 group-hover:to-amber-600 transition-colors">
                  <Play className="mr-2" size={16} />
                  Iniciar con Nombre
                </Button>
              </CardContent>
            </Link>
          </Card>

          {/* Event Management - Admin */}
          <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-2 hover:border-purple-500">
            <Link href="/admin/eventos">
              <CardHeader className="text-center pb-4">
                <div className="bg-gradient-to-r from-purple-100 to-indigo-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 group-hover:from-purple-200 group-hover:to-indigo-200 transition-colors">
                  <Calendar className="text-purple-500 w-8 h-8" />
                </div>
                <CardTitle className="text-xl">Gestión de Eventos</CardTitle>
                <CardDescription className="text-neutral-500">
                  Crea y administra eventos para organizar las fotos por cliente
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-purple-500 rounded-full mr-2"></div>
                    Crear eventos con nombre y fecha
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-purple-500 rounded-full mr-2"></div>
                    Activar evento para vincular fotos
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-purple-500 rounded-full mr-2"></div>
                    Link compartible para clientes
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-purple-500 rounded-full mr-2"></div>
                    Galería en tiempo real por evento
                  </div>
                </div>
                
                <Button className="w-full mt-6 bg-gradient-to-r from-purple-500 to-indigo-500 text-white group-hover:from-purple-600 group-hover:to-indigo-600 transition-colors">
                  <Calendar className="mr-2" size={16} />
                  Gestionar Eventos
                </Button>
              </CardContent>
            </Link>
          </Card>

          {/* Event Gallery - Admin */}
          <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-2 hover:border-slate-500">
            <Link href="/event-gallery">
              <CardHeader className="text-center pb-4">
                <div className="bg-gradient-to-r from-slate-100 to-gray-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 group-hover:from-slate-200 group-hover:to-gray-200 transition-colors">
                  <ImageIcon className="text-slate-500 w-8 h-8" />
                </div>
                <CardTitle className="text-xl">Galería de Eventos</CardTitle>
                <CardDescription className="text-neutral-500">
                  Accede a todas las fotos tomadas en eventos anteriores y descárgalas
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-slate-500 rounded-full mr-2"></div>
                    Historial de fotos por fecha
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-slate-500 rounded-full mr-2"></div>
                    Vista previa de imágenes
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-slate-500 rounded-full mr-2"></div>
                    Descarga masiva como ZIP
                  </div>
                  <div className="flex items-center text-sm text-neutral-600">
                    <div className="w-2 h-2 bg-slate-500 rounded-full mr-2"></div>
                    Incluye originales y procesadas
                  </div>
                </div>
                
                <Button className="w-full mt-6 bg-gradient-to-r from-slate-500 to-gray-500 text-white group-hover:from-slate-600 group-hover:to-gray-600 transition-colors">
                  <Download className="mr-2" size={16} />
                  Ver Galería de Eventos
                </Button>
              </CardContent>
            </Link>
          </Card>

        </div>

        {/* Footer Info */}
        <div className="text-center mt-16">
          <div className="bg-white rounded-lg p-8 shadow-sm border border-neutral-200 max-w-3xl mx-auto">
            <h3 className="text-lg font-semibold text-secondary mb-4">How It Works</h3>
            <div className="grid md:grid-cols-3 gap-6 text-sm text-neutral-600">
              <div className="text-center">
                <div className="bg-primary/10 p-3 rounded-full w-12 h-12 mx-auto mb-3 flex items-center justify-center">
                  <span className="text-primary font-bold">1</span>
                </div>
                <p><strong>Choose Workflow</strong><br />Select the specialized transformation that fits your needs</p>
              </div>
              <div className="text-center">
                <div className="bg-primary/10 p-3 rounded-full w-12 h-12 mx-auto mb-3 flex items-center justify-center">
                  <span className="text-primary font-bold">2</span>
                </div>
                <p><strong>Upload or Capture</strong><br />Provide your image through camera or file upload</p>
              </div>
              <div className="text-center">
                <div className="bg-primary/10 p-3 rounded-full w-12 h-12 mx-auto mb-3 flex items-center justify-center">
                  <span className="text-primary font-bold">3</span>
                </div>
                <p><strong>AI Transform</strong><br />Let our advanced AI models create your transformed image</p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}