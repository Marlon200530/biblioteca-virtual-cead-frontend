import { useMemo, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Book, Users, Shield, ArrowRight, Mail } from 'lucide-react';
import { MaterialCard } from '@/components/library/MaterialCard';
import { MaterialGridSkeleton } from '@/components/library/MaterialCardSkeleton';
import { usePublicMaterials } from '@/hooks/usePublicMaterials';

const Index = () => {
  const navigate = useNavigate();
  const { materials: publicMaterialsRaw, isLoading: isMaterialsLoading, error: materialsError } = usePublicMaterials();
  const publicMaterials = useMemo(() => publicMaterialsRaw.slice(0, 6), [publicMaterialsRaw]);
  const [showSkeleton, setShowSkeleton] = useState(true);

  useEffect(() => {
    if (!isMaterialsLoading) {
      const timeout = window.setTimeout(() => setShowSkeleton(false), 1200);
      return () => window.clearTimeout(timeout);
    }
    setShowSkeleton(true);
    return undefined;
  }, [isMaterialsLoading]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50/50 text-slate-900">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-xl border-b border-slate-200/60">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            {/* Logo */}
            <div className="flex items-center gap-4">
              <img
                src="/cead_logo.png"
                alt="CEAD"
                className="w-12 h-12 object-contain"
              />
              <div className="hidden sm:block">
                <p className="text-base font-semibold text-slate-900 tracking-tight">CEAD/UP</p>
                <p className="text-sm text-slate-500">Biblioteca Virtual</p>
              </div>
            </div>

            {/* Navigation */}
            <nav className="hidden md:flex items-center gap-8">
              <a href="#inicio" className="text-sm font-medium text-slate-600 hover:text-emerald-600 transition-colors">
                Início
              </a>
              <a href="#materiais" className="text-sm font-medium text-slate-600 hover:text-emerald-600 transition-colors">
                Materiais
              </a>
              <a href="#sobre" className="text-sm font-medium text-slate-600 hover:text-emerald-600 transition-colors">
                Sobre
              </a>
              <a href="#recursos" className="text-sm font-medium text-slate-600 hover:text-emerald-600 transition-colors">
                Recursos
              </a>
              <a href="#contacto" className="text-sm font-medium text-slate-600 hover:text-emerald-600 transition-colors">
                Contacto
              </a>
            </nav>

            {/* CTA Buttons */}
            <div className="flex items-center gap-2 sm:gap-3">
              <Button
                asChild
                variant="outline"
                size="sm"
                className="h-9 border-slate-300 text-slate-700 hover:bg-slate-50"
              >
                <Link to="/login">Entrar</Link>
              </Button>
              <Button
                asChild
                size="sm"
                className="h-9 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/30"
              >
                <Link to="/materials">Materiais públicos</Link>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="pt-20">
        {/* Hero Section */}
        <section id="inicio" className="relative py-24 lg:py-32 overflow-hidden">
          {/* Background decoration */}
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute -top-40 -right-40 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl"></div>
            <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-teal-500/5 rounded-full blur-3xl"></div>
          </div>

          <div className="relative max-w-7xl mx-auto px-6 lg:px-8">
            <div className="grid lg:grid-cols-2 gap-16 items-center">
              {/* Content */}
              <div className="space-y-8">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-50 border border-emerald-100">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                  <span className="text-sm font-medium text-emerald-700">Biblioteca virtual para a comunidade CEAD/UP</span>
                </div>
                
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-slate-900 leading-tight tracking-tight">
                  Acesso a materiais académicos digitais
                </h1>
                
                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                  Plataforma institucional para consulta segura de módulos e publicações,
                  organizada por curso e ano, pensada para a comunidade universitária.
                </p>
                
                <div className="flex flex-col sm:flex-row gap-4 pt-4">
                  <Button asChild size="lg" className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/30 group">
                    <Link to="/materials" className="flex items-center gap-2">
                      Ver materiais públicos
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="outline" className="border-2 border-slate-300 hover:bg-slate-50">
                    <Link to="/login">Entrar na plataforma</Link>
                  </Button>
                </div>
              </div>

              {/* Visual */}
              <div className="relative">
                <div className="relative aspect-[4/3] rounded-3xl bg-gradient-to-br from-slate-100 to-slate-50 border border-slate-200 overflow-hidden shadow-2xl shadow-slate-900/10">
                  <div className="absolute inset-0 bg-[linear-gradient(to_right,#f1f5f910_1px,transparent_1px),linear-gradient(to_bottom,#f1f5f910_1px,transparent_1px)] bg-[size:4rem_4rem]"></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-64 h-48 bg-white rounded-2xl shadow-xl border border-slate-200 p-6 space-y-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                          <Book className="w-5 h-5 text-emerald-600" />
                        </div>
                        <div className="flex-1">
                          <div className="h-3 bg-slate-200 rounded w-24 mb-2"></div>
                          <div className="h-2 bg-slate-100 rounded w-16"></div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="h-2 bg-slate-100 rounded"></div>
                        <div className="h-2 bg-slate-100 rounded w-5/6"></div>
                        <div className="h-2 bg-slate-100 rounded w-4/6"></div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="absolute -bottom-6 -right-6 w-32 h-32 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-3xl opacity-20 blur-2xl"></div>
              </div>
            </div>
          </div>
        </section>

        {/* Public materials */}
        <section id="materiais" className="py-20 bg-white border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-10">
              <div>
                <p className="text-sm text-emerald-600 font-medium">Materiais abertos</p>
                <h2 className="text-3xl sm:text-4xl font-semibold text-slate-900">Livros, manuais, apostilas e artigos</h2>
                <p className="text-base sm:text-lg text-slate-600 mt-2 max-w-2xl">
                  Consulte conteúdos públicos disponíveis para toda a comunidade académica, com curadoria institucional.
                </p>
              </div>
              <Button asChild variant="outline">
                <Link to="/materials">Ver todos os públicos</Link>
              </Button>
            </div>

            {showSkeleton ? (
              <MaterialGridSkeleton count={6} />
            ) : materialsError ? (
              <div className="rounded-2xl border border-border bg-muted/30 p-10 text-center text-muted-foreground">
                {materialsError}
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {publicMaterials.map((material) => (
                  <MaterialCard
                    key={material.id}
                    material={material}
                    onRead={(id) => navigate(`/materials/${id}/read`)}
                    showYear={false}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* About Section */}
        <section id="sobre" className="py-24 bg-white border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="grid lg:grid-cols-2 gap-16 items-center">
              {/* Visual */}
              <div className="order-2 lg:order-1">
                <div className="relative aspect-[4/3] rounded-3xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100 overflow-hidden shadow-xl">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(16,185,129,0.1),transparent)]"></div>
                  <div className="absolute inset-0 flex items-center justify-center p-8">
                    <div className="grid grid-cols-2 gap-4 w-full">
                      <div className="bg-white rounded-xl p-4 shadow-lg border border-slate-200">
                        <div className="w-8 h-8 bg-emerald-100 rounded-lg mb-3"></div>
                        <div className="h-2 bg-slate-100 rounded mb-2"></div>
                        <div className="h-2 bg-slate-100 rounded w-4/5"></div>
                      </div>
                      <div className="bg-white rounded-xl p-4 shadow-lg border border-slate-200 mt-6">
                        <div className="w-8 h-8 bg-teal-100 rounded-lg mb-3"></div>
                        <div className="h-2 bg-slate-100 rounded mb-2"></div>
                        <div className="h-2 bg-slate-100 rounded w-3/5"></div>
                      </div>
                      <div className="bg-white rounded-xl p-4 shadow-lg border border-slate-200 -mt-6">
                        <div className="w-8 h-8 bg-emerald-100 rounded-lg mb-3"></div>
                        <div className="h-2 bg-slate-100 rounded mb-2"></div>
                        <div className="h-2 bg-slate-100 rounded w-4/5"></div>
                      </div>
                      <div className="bg-white rounded-xl p-4 shadow-lg border border-slate-200">
                        <div className="w-8 h-8 bg-teal-100 rounded-lg mb-3"></div>
                        <div className="h-2 bg-slate-100 rounded mb-2"></div>
                        <div className="h-2 bg-slate-100 rounded w-2/5"></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Content */}
              <div className="space-y-6 order-1 lg:order-2">
                <div className="inline-block px-4 py-1.5 rounded-full bg-emerald-50 border border-emerald-100">
                  <span className="text-sm font-medium text-emerald-700">Organização</span>
                </div>
                
                <h2 className="text-4xl lg:text-5xl font-bold text-slate-900 leading-tight tracking-tight">
                  Gestão académica de conteúdos com consistência
                </h2>
                
                <p className="text-lg sm:text-xl text-slate-600 leading-relaxed">
                  Centralize a organização de materiais didáticos, com controlo por curso e ano,
                  garantindo acesso rápido e linguagem uniforme.
                </p>
                
                <Button asChild variant="outline" className="border-2 border-slate-300 hover:bg-slate-50">
                  <a href="#recursos">Explorar manuais</a>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="recursos" className="py-24">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-4xl lg:text-5xl font-bold text-slate-900 mb-4 tracking-tight">
                Recursos da plataforma
              </h2>
              <p className="text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto">
                Ferramentas e funcionalidades pensadas para a comunidade académica, sem complicações.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              {/* Feature 1 */}
              <div className="group relative bg-white rounded-2xl border border-slate-200 p-8 hover:shadow-xl hover:shadow-slate-900/10 transition-all duration-300">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-t-2xl"></div>
                <div className="w-14 h-14 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-emerald-500/30 group-hover:scale-110 transition-transform">
                  <Users className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900 mb-3">
                  Comunidade académica conectada
                </h3>
                <p className="text-slate-600 leading-relaxed">
                  Estudantes e docentes encontram conteúdos de forma simples e organizada, 
                  com navegação clara e rápida.
                </p>
              </div>

              {/* Feature 2 */}
              <div className="group relative bg-white rounded-2xl border border-slate-200 p-8 hover:shadow-xl hover:shadow-slate-900/10 transition-all duration-300">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-t-2xl"></div>
                <div className="w-14 h-14 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-emerald-500/30 group-hover:scale-110 transition-transform">
                  <Book className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900 mb-3">
                  Materiais por curso e ano
                </h3>
                <p className="text-slate-600 leading-relaxed">
                  Estrutura pensada para facilitar a pesquisa e manter a coerência dos conteúdos.
                </p>
              </div>

              {/* Feature 3 */}
              <div className="group relative bg-white rounded-2xl border border-slate-200 p-8 hover:shadow-xl hover:shadow-slate-900/10 transition-all duration-300">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-t-2xl"></div>
                <div className="w-14 h-14 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-emerald-500/30 group-hover:scale-110 transition-transform">
                  <Shield className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900 mb-3">
                  Disponibilidade e controlo
                </h3>
                <p className="text-slate-600 leading-relaxed">
                  Gestão centralizada com acesso controlado para garantir integridade e segurança.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Institutional Section */}
        <section className="py-24 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white relative overflow-hidden">
          {/* Background decoration */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-0 left-0 w-full h-full bg-[linear-gradient(to_right,#ffffff08_1px,transparent_1px),linear-gradient(to_bottom,#ffffff08_1px,transparent_1px)] bg-[size:4rem_4rem]"></div>
          </div>

          <div className="relative max-w-7xl mx-auto px-6 lg:px-8">
            <div className="grid lg:grid-cols-2 gap-16 items-center">
              {/* Content */}
              <div className="space-y-6">
                <div className="inline-block px-4 py-1.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm">
                  <span className="text-sm font-medium text-emerald-300">Institucional</span>
                </div>
                
                <h2 className="text-4xl lg:text-5xl font-bold leading-tight tracking-tight">
                  Feita para a realidade da instituição
                </h2>
                
                <p className="text-lg sm:text-xl text-slate-300 leading-relaxed">
                  Criada para responder às necessidades da instituição, com processos claros
                  de publicação, revisão e acompanhamento.
                </p>
                
                <Button asChild size="lg" className="bg-white text-slate-900 hover:bg-slate-100 shadow-xl">
                  <Link to="/login">Conhecer funcionalidades</Link>
                </Button>
              </div>

              {/* Visual */}
              <div className="relative">
                <div className="relative aspect-[4/3] rounded-3xl bg-gradient-to-br from-slate-800 to-slate-700 border border-slate-600 overflow-hidden shadow-2xl">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(255,255,255,0.05),transparent)]"></div>
                  <div className="absolute inset-0 flex items-center justify-center p-8">
                    <div className="w-full max-w-sm bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-600 p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="h-3 w-24 bg-slate-600 rounded"></div>
                        <div className="h-3 w-3 bg-emerald-400 rounded-full"></div>
                      </div>
                      <div className="space-y-3">
                        <div className="h-16 bg-slate-700/50 rounded-xl border border-slate-600"></div>
                        <div className="h-16 bg-slate-700/50 rounded-xl border border-slate-600"></div>
                        <div className="h-16 bg-slate-700/50 rounded-xl border border-slate-600"></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Contact Section */}
        <section id="contacto" className="py-24">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="relative rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 p-12 lg:p-16 overflow-hidden shadow-2xl shadow-emerald-900/30">
              {/* Background decoration */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(255,255,255,0.1),transparent)]"></div>
              
              <div className="relative flex flex-col lg:flex-row items-center justify-between gap-8">
                <div className="text-center lg:text-left">
                  <h3 className="text-3xl lg:text-4xl font-bold text-white mb-3">
                    Precisa de apoio?
                  </h3>
                  <p className="text-lg sm:text-xl text-emerald-50">
                    Entre em contacto com a equipa do CEAD para suporte e informações adicionais.
                  </p>
                </div>
                
                <Button asChild size="lg" className="bg-white text-emerald-700 hover:bg-slate-50 shadow-xl group shrink-0">
                  <a href="mailto:suporte@cead.up.mz" className="flex items-center gap-2">
                    <Mail className="w-5 h-5" />
                    Contactar suporte
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-300 py-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            {/* Logo and Copyright */}
            <div className="flex items-center gap-4">
              <img
                src="/cead_logo.png"
                alt="CEAD"
                className="w-10 h-10 object-contain"
              />
              <span className="text-sm">© 2026 CEAD – Universidade Pedagógica</span>
            </div>

            {/* Footer Navigation */}
          <div className="flex items-center gap-6">
            <a href="#inicio" className="text-sm hover:text-white transition-colors">Início</a>
            <a href="#materiais" className="text-sm hover:text-white transition-colors">Materiais</a>
            <a href="#sobre" className="text-sm hover:text-white transition-colors">Sobre</a>
            <a href="#recursos" className="text-sm hover:text-white transition-colors">Recursos</a>
            <a href="#contacto" className="text-sm hover:text-white transition-colors">Contacto</a>
          </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
