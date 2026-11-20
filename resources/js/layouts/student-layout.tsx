import AppLogo from '@/components/app-logo';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Toaster } from '@/components/ui/sonner';
import { UserMenuContent } from '@/components/user-menu-content';
import { useFlashToast } from '@/hooks/use-flash-toast';
import { useInitials } from '@/hooks/use-initials';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { type ReactNode } from 'react';

/**
 * Student area: top navigation (no sidebar) so content gets the full width.
 */
export default function StudentLayout({ children, breadcrumbs = [] }: { children: ReactNode; breadcrumbs?: BreadcrumbItem[] }) {
    const { auth } = usePage<SharedData>().props;
    const path = usePage().url.split('?')[0];
    const getInitials = useInitials();
    useFlashToast();

    const nav = [{ title: 'Course', href: '/courses', active: path === '/courses' || path.startsWith('/courses/') }];
    if (auth.user.role === 'admin') nav.push({ title: 'Admin', href: '/admin/courses', active: false });

    return (
        <div className="flex min-h-screen flex-col">
            <header className="border-border border-b">
                <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-6 px-4 md:px-6 lg:px-8">
                    <Link href="/courses" className="flex items-center" aria-label="LearnHub, ke katalog course">
                        <AppLogo />
                    </Link>
                    <nav className="flex h-full items-stretch gap-4" aria-label="Utama">
                        {nav.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                aria-current={item.active ? 'page' : undefined}
                                className={cn(
                                    'flex items-center border-b-2 text-sm transition-colors',
                                    item.active ? 'border-foreground font-medium' : 'text-muted-foreground hover:text-foreground border-transparent',
                                )}
                            >
                                {item.title}
                            </Link>
                        ))}
                    </nav>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="ml-auto h-10 gap-2 px-2" aria-label="Menu akun">
                                <Avatar className="border-border size-7 border">
                                    <AvatarFallback className="bg-muted text-foreground text-xs font-medium">
                                        {getInitials(auth.user.name)}
                                    </AvatarFallback>
                                </Avatar>
                                <span className="hidden text-sm sm:inline">{auth.user.name}</span>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="w-56" align="end">
                            <UserMenuContent user={auth.user} />
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </header>

            {breadcrumbs.length > 1 && (
                <div className="mx-auto w-full max-w-6xl px-4 pt-4 md:px-6 lg:px-8">
                    <Breadcrumbs breadcrumbs={breadcrumbs} />
                </div>
            )}

            <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 p-4 md:p-6 lg:p-8">{children}</main>
            <Toaster position="bottom-right" />
        </div>
    );
}
