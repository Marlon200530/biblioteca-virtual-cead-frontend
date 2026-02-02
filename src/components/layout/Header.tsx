import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Search,
  Heart,
  BookOpen,
  Layers,
  User,
  LogOut,
  Shield,
  Settings,
  ArrowLeft,
  Clock,
  Sparkles,
  FolderHeart,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";

import { User as UserType } from "@/types";
import { getInitials } from "@/utils/formatters";
import { NotificationBell } from "@/components/library/NotificationBell";
import { Notification } from "@/hooks/useNotifications";
import {
  addRecentSearch,
  clearRecentSearches,
  readRecentSearches,
} from "@/utils/searchStorage";
import { api } from "@/lib/api";

type SearchSuggestion = {
  id: string;
  title: string;
  course?: string;
  type?: string;
};
// import Logo from 

interface HeaderProps {
  user: UserType;
  onLogout: () => void;
  notifications: Notification[];
  unreadCount: number;
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onClearNotifications: () => void;
}

export function Header({
  user,
  onLogout,
  notifications,
  unreadCount,
  onMarkAsRead,
  onMarkAllAsRead,
  onClearNotifications,
}: HeaderProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const isAdminOnly = user.role === "ADMIN";
  const isManager = user.role === "GESTOR_CONTEUDO";
  const isAdminArea = (isAdminOnly || isManager) && location.pathname.startsWith("/app/admin");
  const hideReaderNav = isAdminArea;
  const showSearch = !(isAdminOnly || isManager);
  const showFavorites = !(isAdminOnly || isManager);

  useEffect(() => {
    setRecentSearches(readRecentSearches());
  }, []);

  const filteredRecent = useMemo(() => {
    if (!searchQuery.trim()) return recentSearches;
    const query = searchQuery.trim().toLowerCase();
    return recentSearches.filter((item) => item.toLowerCase().includes(query));
  }, [recentSearches, searchQuery]);

  useEffect(() => {
    if (!searchOpen) return;
    const query = searchQuery.trim();
    if (!query) {
      setSuggestions([]);
      return;
    }

    let cancelled = false;
    const timeout = window.setTimeout(async () => {
      setIsSuggesting(true);
      try {
        const response = await api.materials.listWithMeta({ q: query, page: 1, limit: 6 });
        if (cancelled) return;
        const list = Array.isArray(response?.data) ? response.data : [];
        const next = list
          .map((raw) => {
            const item = raw as Record<string, unknown>;
            return {
              id: (item.id as string) ?? "",
              title: (item.title as string) ?? (item.titulo as string) ?? "",
              course: (item.course as string) ?? (item.curso as string),
              type:
                (item.type as string) ??
                (item.tipo as string) ??
                (item.materialType as string) ??
                (item.material_type as string),
            };
          })
          .filter((item) => item.id && item.title)
          .slice(0, 6);
        setSuggestions(next);
      } catch {
        if (!cancelled) setSuggestions([]);
      } finally {
        if (!cancelled) setIsSuggesting(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [searchOpen, searchQuery]);

  const goToSearch = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    const next = addRecentSearch(trimmed);
    setRecentSearches(next);
    setSearchOpen(false);
    navigate(`/app/search?q=${encodeURIComponent(trimmed)}`);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    goToSearch(searchQuery);
  };

  return (
    <header className="sticky top-0 z-50 bg-background border-b border-border">
      <div className="page-container">
        <div className="flex items-center justify-between h-16 gap-6">
          <Link to="/app" className="flex items-center gap-2 shrink-0">
            <img
              src="/cead_logo.png"
              alt="CEAD"
              className="w-12 h-12 sm:w-14 sm:h-14 object-contain"
            />
          </Link>

          {!hideReaderNav && showSearch && (
            <form onSubmit={handleSearch} className="flex-1 max-w-md">
              <Popover open={searchOpen} onOpenChange={setSearchOpen}>
                <PopoverTrigger asChild>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      ref={searchInputRef}
                      type="search"
                      placeholder="Pesquisar..."
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        if (!searchOpen) setSearchOpen(true);
                      }}
                      onFocus={() => setSearchOpen(true)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setSearchOpen(false);
                      }}
                      className="pl-10 bg-secondary border-0"
                    />
                  </div>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  sideOffset={8}
                  className="w-[min(520px,90vw)] p-0"
                  onOpenAutoFocus={(event) => event.preventDefault()}
                  onMouseDown={(event) => event.preventDefault()}
                  onInteractOutside={(event) => {
                    const target = event.target as Node | null;
                    if (searchInputRef.current && target && searchInputRef.current.contains(target)) {
                      event.preventDefault();
                      return;
                    }
                    setSearchOpen(false);
                  }}
                >
                  <Command>
                    <CommandList>
                      <CommandEmpty className="text-sm text-muted-foreground">
                        Sem sugestões.
                      </CommandEmpty>
                      {suggestions.length > 0 && (
                        <CommandGroup heading="Sugestoes">
                          {suggestions.map((item) => (
                            <CommandItem
                              key={item.id}
                              onSelect={() => {
                                setSearchOpen(false);
                                navigate(`/app/reader/${item.id}`);
                              }}
                            >
                              <span className="flex flex-col">
                                <span className="text-sm font-medium">{item.title}</span>
                                <span className="text-xs text-muted-foreground">
                                  {item.course || "Sem curso"}
                                  {item.type ? ` · ${item.type}` : ""}
                                </span>
                              </span>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      )}
                      {!!searchQuery.trim() && (
                        <CommandGroup heading="Pesquisar por">
                          <CommandItem onSelect={() => goToSearch(searchQuery)}>
                            <Sparkles className="mr-2 h-4 w-4 text-primary" />
                            {searchQuery.trim()}
                          </CommandItem>
                        </CommandGroup>
                      )}
                      {isSuggesting && (
                        <>
                          <CommandSeparator />
                          <CommandGroup heading="A procurar...">
                            <CommandItem className="text-xs text-muted-foreground">
                              A carregar sugestoes
                            </CommandItem>
                          </CommandGroup>
                        </>
                      )}
                      {filteredRecent.length > 0 && (
                        <>
                          <CommandSeparator />
                          <CommandGroup heading="Pesquisas recentes">
                            {filteredRecent.map((item) => (
                              <CommandItem key={item} onSelect={() => goToSearch(item)}>
                                <Clock className="mr-2 h-4 w-4 text-muted-foreground" />
                                {item}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                          <CommandGroup>
                            <CommandItem
                              onSelect={() => {
                                clearRecentSearches();
                                setRecentSearches([]);
                              }}
                              className="text-xs text-muted-foreground"
                            >
                              Limpar histórico
                            </CommandItem>
                          </CommandGroup>
                        </>
                      )}
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </form>
          )}

          <nav className="flex items-center gap-2">
            {/* Quando admin estiver na área admin, mostra botão “Voltar” */}
            {hideReaderNav && null}

            {/* Biblioteca (normal) */}
            {!hideReaderNav && !(isAdminOnly || isManager) && (
              <Button variant="ghost" asChild className="hidden sm:flex">
                <Link to="/app">
                  <BookOpen className="w-4 h-4 mr-2" />
                  Biblioteca
                </Link>
              </Button>
            )}

            {!hideReaderNav && !(isAdminOnly || isManager) && (
              <Button variant="ghost" asChild className="hidden sm:flex">
                <Link to="/app/temas-transversais">
                  <Layers className="w-4 h-4 mr-2" />
                  Temas transversais
                </Link>
              </Button>
            )}

            {/* Favoritos (não faz sentido na gestão) */}
            {!hideReaderNav && showFavorites && (
              <Button variant="ghost" asChild className="hidden sm:flex">
                <Link to="/app/favorites">
                  <Heart className="w-4 h-4 mr-2" />
                  Favoritos
                </Link>
              </Button>
            )}

            {!hideReaderNav && showFavorites && (
              <Button variant="ghost" asChild className="hidden sm:flex">
                <Link to="/app/collections">
                  <FolderHeart className="w-4 h-4 mr-2" />
                  Coleções
                </Link>
              </Button>
            )}

            {/* Gestão (só admin) */}
            {(isAdminOnly || isManager) && (
              <>
                <Button
                  variant={isAdminArea ? "secondary" : "ghost"}
                  asChild
                  className="hidden sm:flex"
                >
                  <Link to="/app">
                    <BookOpen className="w-4 h-4 mr-2" />
                    Painel
                  </Link>
                </Button>
                <Button
                  variant={isAdminArea ? "secondary" : "ghost"}
                  asChild
                  className="hidden sm:flex"
                >
                  <Link to={isAdminOnly ? "/app/admin/users" : "/app/admin"}>
                    <Settings className="w-4 h-4 mr-2" />
                    Gestão
                  </Link>
                </Button>
              </>
            )}

            {/* Notificações (remover no admin area) */}
            {!hideReaderNav && !(isAdminOnly || isManager) && (
              <NotificationBell
                notifications={notifications}
                unreadCount={unreadCount}
                onMarkAsRead={onMarkAsRead}
                onMarkAllAsRead={onMarkAllAsRead}
                onClear={onClearNotifications}
              />
            )}

            {/* User menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-primary text-primary-foreground">
                      {getInitials(user.nome)}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end" className="w-56">
                <div className="flex items-center justify-start gap-2 p-2">
                  <div className="flex flex-col space-y-1 leading-none">
                    <p className="font-medium">{user.nome}</p>
                    <p className="text-sm text-muted-foreground">{user.codigo}</p>

                    {(isAdminOnly || isManager) && (
                      <div className="flex items-center gap-1 mt-1">
                        <Shield className="w-3 h-3 text-primary" />
                        <span className="text-xs text-primary font-medium">
                          {user.role === "ADMIN" ? "Administrador" : "Gestor de Conteúdo"}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <DropdownMenuSeparator />

                {/* Itens mobile: também respeitam hideReaderNav */}
                {!hideReaderNav && !(isAdminOnly || isManager) && (
                  <>
                    <DropdownMenuItem asChild className="sm:hidden">
                      <Link to="/app">
                        <BookOpen className="w-4 h-4 mr-2" />
                        Biblioteca
                      </Link>
                    </DropdownMenuItem>

                    {! (isAdminOnly || isManager) && (
                      <DropdownMenuItem asChild className="sm:hidden">
                        <Link to="/app/temas-transversais">
                          <Layers className="w-4 h-4 mr-2" />
                          Temas transversais
                        </Link>
                      </DropdownMenuItem>
                    )}

                    {showFavorites && (
                      <DropdownMenuItem asChild className="sm:hidden">
                        <Link to="/app/favorites">
                          <Heart className="w-4 h-4 mr-2" />
                          Favoritos
                        </Link>
                      </DropdownMenuItem>
                    )}

                    {showFavorites && (
                      <DropdownMenuItem asChild className="sm:hidden">
                        <Link to="/app/collections">
                          <FolderHeart className="w-4 h-4 mr-2" />
                          Coleções
                        </Link>
                      </DropdownMenuItem>
                    )}
                  </>
                )}

                {(isAdminOnly || isManager) && (
                  <>
                    <DropdownMenuItem asChild className="sm:hidden">
                      <Link to="/app">
                        <BookOpen className="w-4 h-4 mr-2" />
                        Painel
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild className="sm:hidden">
                      <Link to={isAdminOnly ? "/app/admin/users" : "/app/admin"}>
                        <Settings className="w-4 h-4 mr-2" />
                        Gestão
                      </Link>
                    </DropdownMenuItem>
                  </>
                )}

                <DropdownMenuItem asChild>
                  <Link to="/app/profile">
                    <User className="w-4 h-4 mr-2" />
                    Perfil
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  onClick={onLogout}
                  className="text-destructive focus:text-destructive"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Terminar sessão
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>
        </div>
      </div>
    </header>
  );
}
