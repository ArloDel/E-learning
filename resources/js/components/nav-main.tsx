import { SidebarGroup, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { type NavItem } from '@/types';
import { Link, usePage } from '@inertiajs/react';

export function NavMain({ items = [] }: { items: NavItem[] }) {
    const page = usePage();
    const path = page.url.split('?')[0];

    // Most specific match wins, so "/admin/courses/1" highlights "Course" and not a shorter prefix.
    const active = items.filter((item) => path === item.url || path.startsWith(item.url + '/')).sort((a, b) => b.url.length - a.url.length)[0];

    return (
        <SidebarGroup className="px-2 py-2">
            <SidebarMenu>
                {items.map((item) => (
                    <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton asChild isActive={item === active} tooltip={item.title}>
                            <Link href={item.url} prefetch>
                                {item.icon && <item.icon strokeWidth={1.5} />}
                                <span>{item.title}</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                ))}
            </SidebarMenu>
        </SidebarGroup>
    );
}
