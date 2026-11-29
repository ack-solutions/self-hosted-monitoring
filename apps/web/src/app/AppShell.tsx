import DarkModeRounded from '@mui/icons-material/DarkModeRounded';
import LightModeRounded from '@mui/icons-material/LightModeRounded';
import LogoutRounded from '@mui/icons-material/LogoutRounded';
import MenuRounded from '@mui/icons-material/MenuRounded';
import MonitorHeartRounded from '@mui/icons-material/MonitorHeartRounded';
import ReportProblemRounded from '@mui/icons-material/ReportProblemRounded';
import SearchRounded from '@mui/icons-material/SearchRounded';
import SettingsBrightnessRounded from '@mui/icons-material/SettingsBrightnessRounded';
import SettingsRounded from '@mui/icons-material/SettingsRounded';
import SpaceDashboardRounded from '@mui/icons-material/SpaceDashboardRounded';
import AppBar from '@mui/material/AppBar';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Toolbar from '@mui/material/Toolbar';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { useIncidents, useLogout, useSession } from '@shm/data-access';
import type { ThemePreference } from '@shm/shared';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { Brand } from '../components/Brand.js';
import { useThemePreference } from './theme-preference.js';

const DRAWER_WIDTH = 256;

interface NavItem {
  label: string;
  href: string;
  icon: ReactNode;
  match: (path: string) => boolean;
  countKey?: 'openIncidents';
}

const NAV_SECTIONS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Overview',
    items: [
      { label: 'Dashboard', href: '/', icon: <SpaceDashboardRounded />, match: (p) => p === '/' },
    ],
  },
  {
    title: 'Monitoring',
    items: [
      {
        label: 'Monitors',
        href: '/monitors',
        icon: <MonitorHeartRounded />,
        match: (p) => p.startsWith('/monitors'),
      },
      {
        label: 'Incidents',
        href: '/incidents',
        icon: <ReportProblemRounded />,
        match: (p) => p.startsWith('/incidents'),
        countKey: 'openIncidents',
      },
    ],
  },
  {
    title: 'Account',
    items: [
      {
        label: 'Settings',
        href: '/settings',
        icon: <SettingsRounded />,
        match: (p) => p.startsWith('/settings'),
      },
    ],
  },
];

const THEME_OPTIONS: { value: ThemePreference; label: string; icon: ReactNode }[] = [
  { value: 'system', label: 'System', icon: <SettingsBrightnessRounded fontSize="small" /> },
  { value: 'light', label: 'Light', icon: <LightModeRounded fontSize="small" /> },
  { value: 'dark', label: 'Dark', icon: <DarkModeRounded fontSize="small" /> },
];

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');
}

function UserAvatar({ name, size = 34 }: { name: string; size?: number }) {
  return (
    <Avatar
      sx={(theme) => ({
        width: size,
        height: size,
        fontSize: '0.8125rem',
        fontWeight: 700,
        color: theme.vars.palette.primary.main,
        backgroundColor: theme.vars.palette.accent.surface,
      })}
    >
      {initials(name)}
    </Avatar>
  );
}

function Navigation({ onNavigate, onSignOut }: { onNavigate?: () => void; onSignOut: () => void }) {
  const { pathname } = useLocation();
  const session = useSession();
  const openIncidents = useIncidents({ status: 'open', page: 1, pageSize: 1 });
  const counts = { openIncidents: openIncidents.data?.total ?? 0 };
  const user = session.data?.user;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box sx={{ px: 2.5, height: 68, display: 'flex', alignItems: 'center' }}>
        <Brand />
      </Box>
      <Box
        component="nav"
        aria-label="Main"
        sx={{ px: 1.5, pt: 1, flexGrow: 1, overflowY: 'auto' }}
      >
        {NAV_SECTIONS.map((section) => (
          <Box key={section.title} sx={{ mb: 2 }}>
            <Typography
              variant="overline"
              color="text.secondary"
              component="p"
              sx={{ px: 1.5, mb: 0.5 }}
            >
              {section.title}
            </Typography>
            <List disablePadding sx={{ display: 'grid', gap: 0.5 }}>
              {section.items.map((item) => {
                const selected = item.match(pathname);
                const count = item.countKey ? counts[item.countKey] : 0;
                return (
                  <ListItemButton
                    key={item.href}
                    href={item.href}
                    selected={selected}
                    aria-current={selected ? 'page' : undefined}
                    onClick={onNavigate}
                  >
                    <ListItemIcon>{item.icon}</ListItemIcon>
                    <ListItemText
                      primary={item.label}
                      slotProps={{ primary: { sx: { fontWeight: 600, fontSize: '0.875rem' } } }}
                    />
                    {count > 0 && (
                      <Box
                        component="span"
                        aria-label={`${count} ongoing`}
                        sx={(theme) => ({
                          minWidth: 22,
                          height: 22,
                          px: 0.75,
                          borderRadius: 999,
                          display: 'grid',
                          placeItems: 'center',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          color: theme.vars.palette.status.down.main,
                          backgroundColor: theme.vars.palette.status.down.surface,
                        })}
                      >
                        {count > 99 ? '99+' : count}
                      </Box>
                    )}
                  </ListItemButton>
                );
              })}
            </List>
          </Box>
        ))}
      </Box>
      {user && (
        <Box sx={{ p: 1.5 }}>
          <Box
            sx={(theme) => ({
              display: 'flex',
              alignItems: 'center',
              gap: 1.25,
              p: 1.25,
              borderRadius: '12px',
              border: `1px solid ${theme.vars.palette.divider}`,
              backgroundColor: theme.vars.palette.background.subtle,
            })}
          >
            <UserAvatar name={user.name} />
            <Box sx={{ minWidth: 0, flexGrow: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
                {user.name}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap component="p">
                {user.email}
              </Typography>
            </Box>
            <Tooltip title="Sign out">
              <IconButton aria-label="Sign out" size="small" onClick={onSignOut}>
                <LogoutRounded fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
      )}
    </Box>
  );
}

function MonitorSearch() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    void navigate(q ? `/monitors?q=${encodeURIComponent(q)}` : '/monitors');
    setQuery('');
  };
  return (
    <Box
      component="form"
      role="search"
      onSubmit={submit}
      sx={{ width: { md: 320, lg: 380 }, display: { xs: 'none', md: 'block' } }}
    >
      <TextField
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search monitors by name or URL"
        slotProps={{
          htmlInput: { 'aria-label': 'Search monitors' },
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchRounded fontSize="small" />
              </InputAdornment>
            ),
            sx: (theme) => ({ backgroundColor: theme.vars.palette.background.subtle }),
          },
        }}
      />
    </Box>
  );
}

export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenu, setUserMenu] = useState<HTMLElement | null>(null);
  const [themeMenu, setThemeMenu] = useState<HTMLElement | null>(null);
  const session = useSession();
  const logout = useLogout();
  const navigate = useNavigate();
  const { preference, setPreference } = useThemePreference();
  const user = session.data?.user;
  const currentTheme = THEME_OPTIONS.find((o) => o.value === preference) ?? THEME_OPTIONS[0]!;

  const signOut = () => {
    setUserMenu(null);
    setMobileOpen(false);
    logout.mutate(undefined, { onSettled: () => void navigate('/login', { replace: true }) });
  };

  return (
    <Box sx={{ display: 'flex', minHeight: '100dvh', bgcolor: 'background.default' }}>
      <Box
        component="a"
        href="#main-content"
        sx={{
          position: 'absolute',
          left: 8,
          top: -48,
          zIndex: 2000,
          px: 2,
          py: 1,
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
          borderRadius: 1,
          '&:focus': { top: 8 },
        }}
      >
        Skip to main content
      </Box>

      <Box component="aside" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{ display: { xs: 'block', md: 'none' } }}
          slotProps={{ paper: { sx: { width: DRAWER_WIDTH } } }}
        >
          <Navigation onNavigate={() => setMobileOpen(false)} onSignOut={signOut} />
        </Drawer>
        <Drawer
          variant="permanent"
          open
          sx={{ display: { xs: 'none', md: 'block' } }}
          slotProps={{
            paper: { sx: { width: DRAWER_WIDTH, borderRight: 1, borderColor: 'divider' } },
          }}
        >
          <Navigation onSignOut={signOut} />
        </Drawer>
      </Box>

      <Box sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <AppBar
          position="sticky"
          sx={{
            bgcolor: 'background.paper',
            borderBottom: 1,
            borderColor: 'divider',
            color: 'text.primary',
          }}
        >
          <Toolbar sx={{ gap: 1, minHeight: { xs: 60, md: 68 }, px: { xs: 1, sm: 2, md: 3 } }}>
            <IconButton
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              sx={{ display: { md: 'none' } }}
            >
              <MenuRounded />
            </IconButton>
            <Box sx={{ display: { xs: 'flex', md: 'none' }, minWidth: 0 }}>
              <Brand />
            </Box>
            <MonitorSearch />
            <Box sx={{ flexGrow: 1 }} />
            <Tooltip title={`Theme: ${currentTheme.label}`}>
              <IconButton
                aria-label={`Change theme. Current theme: ${currentTheme.label}`}
                aria-haspopup="menu"
                onClick={(event) => setThemeMenu(event.currentTarget)}
                sx={{ border: 1, borderColor: 'divider' }}
              >
                {currentTheme.icon}
              </IconButton>
            </Tooltip>
            <Menu anchorEl={themeMenu} open={themeMenu !== null} onClose={() => setThemeMenu(null)}>
              {THEME_OPTIONS.map((option) => (
                <MenuItem
                  key={option.value}
                  selected={option.value === preference}
                  onClick={() => {
                    setPreference(option.value);
                    setThemeMenu(null);
                  }}
                >
                  <ListItemIcon>{option.icon}</ListItemIcon>
                  {option.label}
                </MenuItem>
              ))}
            </Menu>
            <Tooltip title="Account">
              <IconButton
                aria-label="Open account menu"
                aria-haspopup="menu"
                onClick={(event) => setUserMenu(event.currentTarget)}
                sx={{ p: 0.5 }}
              >
                {user ? <UserAvatar name={user.name} /> : null}
              </IconButton>
            </Tooltip>
            <Menu
              anchorEl={userMenu}
              open={userMenu !== null}
              onClose={() => setUserMenu(null)}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            >
              <Box sx={{ px: 2, py: 1, maxWidth: 260 }}>
                <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
                  {user?.name}
                </Typography>
                <Typography variant="caption" color="text.secondary" noWrap component="p">
                  {user?.email}
                </Typography>
              </Box>
              <Divider />
              <MenuItem
                onClick={() => {
                  setUserMenu(null);
                  void navigate('/settings');
                }}
              >
                <ListItemIcon>
                  <SettingsRounded fontSize="small" />
                </ListItemIcon>
                Settings
              </MenuItem>
              <MenuItem onClick={signOut}>
                <ListItemIcon>
                  <LogoutRounded fontSize="small" />
                </ListItemIcon>
                Sign out
              </MenuItem>
            </Menu>
          </Toolbar>
        </AppBar>
        <Box
          component="main"
          id="main-content"
          tabIndex={-1}
          sx={{
            flexGrow: 1,
            width: '100%',
            maxWidth: 1480,
            mx: 'auto',
            px: { xs: 2, md: 3, lg: 4 },
            py: { xs: 2.5, md: 3 },
            outline: 'none',
          }}
        >
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
