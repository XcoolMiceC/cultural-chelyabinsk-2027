import { useEffect, useState } from 'react';
import {
  AppBar,
  Layout,
  Menu,
  UserMenu,
  useLogout,
  useNotify,
  usePermissions,
  type AppBarProps,
  type LayoutProps,
  type MenuProps,
} from 'react-admin';
import {
  Box,
  Button,
  Chip,
  ListItemIcon,
  ListItemText,
  MenuItem,
  Stack,
  Typography,
} from '@mui/material';
import {
  Clock,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  MapPin,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { api } from '../api';
import { adminHttpClient } from './dataProvider';

function AdminUserMenu() {
  const logout = useLogout();
  const notify = useNotify();

  const handleLogoutAll = async () => {
    const res = await api.auth.logoutAll();
    if (res.ok) {
      notify('Все JWT-сессии завершены', { type: 'info' });
      await logout();
    }
  };

  return (
    <UserMenu>
      <MenuItem onClick={handleLogoutAll}>
        <ListItemIcon>
          <LogOut size={16} color="#B54A35" />
        </ListItemIcon>
        <ListItemText primary="Выйти со всех устройств" />
      </MenuItem>
    </UserMenu>
  );
}

function AdminAppBar(props: AppBarProps) {
  return (
    <AppBar {...props} userMenu={<AdminUserMenu />} color="primary">
      <Stack
        direction="row"
        alignItems="center"
        spacing={1.5}
        sx={{ flex: 1, minWidth: 0, ml: 0.5 }}
      >
        <Box
          sx={{
            width: 32,
            height: 32,
            borderRadius: '50%',
            bgcolor: '#FFFCF5',
            p: 0.45,
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
          }}
        >
          <img
            src="/images/logo.webp"
            alt=""
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="subtitle1"
            noWrap
            sx={{
              fontFamily: '"Cormorant Garamond", Georgia, serif',
              fontWeight: 700,
              fontSize: { xs: '1.05rem', sm: '1.25rem' },
              lineHeight: 1.1,
              color: '#F7F5F0',
            }}
          >
            Культурный Челябинск
          </Typography>
          <Typography
            variant="caption"
            noWrap
            sx={{
              display: { xs: 'none', sm: 'block' },
              fontFamily: '"JetBrains Mono", monospace',
              fontSize: '0.65rem',
              letterSpacing: '0.1em',
              color: '#9DB0BD',
              textTransform: 'uppercase',
            }}
          >
            Панель модерации и управления
          </Typography>
        </Box>
      </Stack>

      <Chip
        icon={<ShieldCheck size={14} color="#58C49E" />}
        label="JWT + Cookie"
        size="small"
        sx={{
          display: { xs: 'none', md: 'inline-flex' },
          mr: 1.5,
          bgcolor: 'rgba(255,255,255,0.1)',
          color: '#D7F0E6',
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: '0.7rem',
        }}
      />

      <Button
        component="a"
        href="/"
        size="small"
        variant="outlined"
        endIcon={<ExternalLink size={14} />}
        sx={{
          mr: 1,
          color: '#F7F5F0',
          borderColor: 'rgba(247,245,240,0.28)',
          fontSize: '0.78rem',
          px: { xs: 1.25, sm: 2 },
          '&:hover': {
            borderColor: '#F7F5F0',
            bgcolor: 'rgba(255,255,255,0.08)',
          },
        }}
      >
        На карту
      </Button>
    </AppBar>
  );
}

function AdminMenu(props: MenuProps) {
  const { permissions } = usePermissions();
  const [pendingCount, setPendingCount] = useState<number>(0);

  useEffect(() => {
    let active = true;
    adminHttpClient('/api/moderator/queue/count')
      .then(({ json }) => {
        if (active && typeof json?.count === 'number') setPendingCount(json.count);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <Menu {...props} sx={{ pt: 1.5, px: 1 }}>
      <Menu.DashboardItem
        primaryText="Обзор и сессии"
        leftIcon={<LayoutDashboard size={18} />}
        sx={{ borderRadius: 2.5, mb: 0.5 }}
      />
      <Menu.Item
        to="/moderator/queue"
        primaryText={
          pendingCount > 0 ? `Очередь (${pendingCount})` : 'Очередь на проверку'
        }
        leftIcon={<Clock size={18} />}
        sx={{ borderRadius: 2.5, mb: 0.5 }}
      />
      <Menu.Item
        to="/moderator/places"
        primaryText="Все метки"
        leftIcon={<MapPin size={18} />}
        sx={{ borderRadius: 2.5, mb: 0.5 }}
      />
      {permissions === 'admin' && (
        <Menu.Item
          to="/admin/users"
          primaryText="Пользователи"
          leftIcon={<Users size={18} />}
          sx={{ borderRadius: 2.5, mb: 0.5 }}
        />
      )}
    </Menu>
  );
}

export function AdminLayout(props: LayoutProps) {
  return <Layout {...props} appBar={AdminAppBar} menu={AdminMenu} />;
}
