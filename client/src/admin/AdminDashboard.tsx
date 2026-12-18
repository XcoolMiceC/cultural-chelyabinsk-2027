import { useCallback, useEffect, useState } from 'react';
import { Title, useLogout, useNotify, useRedirect } from 'react-admin';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  Stack,
  Typography,
} from '@mui/material';
import {
  CheckCircle2,
  Clock,
  KeyRound,
  LogOut,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { api, type AdminStats, type AuthSessionInfo } from '../api';
import type { User } from '../types';
import { categoryNames } from './dataProvider';

export function AdminDashboard() {
  const notify = useNotify();
  const redirect = useRedirect();
  const logout = useLogout();

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [me, setMe] = useState<{ user: User; session?: AuthSessionInfo } | null>(null);
  const [loading, setLoading] = useState(true);
  const [rotating, setRotating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [statsRes, meRes] = await Promise.all([api.admin.stats(), api.auth.me()]);
    if (statsRes.ok) setStats(statsRes.data);
    if (meRes.ok) setMe(meRes.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleRotateJwt = async () => {
    setRotating(true);
    const res = await api.auth.refresh();
    setRotating(false);
    if (res.ok) {
      notify('Access & Refresh JWT-токены успешно обновлены в HttpOnly-куках', {
        type: 'success',
      });
      await loadData();
    } else {
      notify('Не удалось обновить токен', { type: 'error' });
    }
  };

  const handleLogoutAll = async () => {
    const res = await api.auth.logoutAll();
    if (res.ok) {
      notify('Все сессии отозваны в базе данных', { type: 'info' });
      await logout();
    }
  };

  const formatExpiry = (iso?: string | null) => {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <Box sx={{ p: { xs: 1.5, sm: 2.5, md: 3 }, maxWidth: 1280, mx: 'auto' }}>
      <Title title="Панель управления — Культурный Челябинск" />

      {/* Welcome Banner */}
      <Card
        sx={{
          mb: 3,
          borderRadius: 4,
          background: 'linear-gradient(135deg, #031A29 0%, #0E3147 65%, #1D554B 100%)',
          color: '#F7F5F0',
          border: 'none',
        }}
      >
        <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'flex-start', md: 'center' }}
            spacing={2}
          >
            <Box>
              <Chip
                label={
                  me?.user.role === 'admin'
                    ? 'Администратор портала'
                    : 'Модератор портала'
                }
                size="small"
                sx={{
                  mb: 1,
                  bgcolor: 'rgba(47,143,111,0.28)',
                  color: '#D7F0E6',
                  fontFamily: '"JetBrains Mono", monospace',
                }}
              />
              <Typography variant="h4" sx={{ color: '#F7F5F0', lineHeight: 1.1 }}>
                Добро пожаловать{me?.user.name ? `, ${me.user.name}` : ''}
              </Typography>
              <Typography variant="body2" sx={{ mt: 0.75, color: 'rgba(247,245,240,0.78)' }}>
                Модерация культурных меток, управление ролями и контроль JWT-сессий «Культурный Челябинск — 2027».
              </Typography>
            </Box>

            <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap sx={{ flexShrink: 0 }}>
              <Button
                variant="contained"
                onClick={() => redirect('list', 'moderator/queue')}
                sx={{
                  bgcolor: '#F7F5F0',
                  color: '#031A29',
                  whiteSpace: 'nowrap',
                  '&:hover': { bgcolor: '#FFFFFF' },
                }}
              >
                Очередь ({stats?.places.pending ?? 0})
              </Button>
              <Button
                variant="outlined"
                onClick={() => redirect('list', 'moderator/places')}
                sx={{
                  color: '#F7F5F0',
                  borderColor: 'rgba(247,245,240,0.35)',
                  whiteSpace: 'nowrap',
                  '&:hover': { borderColor: '#FFFFFF' },
                }}
              >
                Все метки
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          {/* KPI Metric Cards */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {[
              {
                label: 'На модерации',
                value: stats?.places.pending ?? 0,
                hint: 'Ожидают проверки',
                color: '#A67C52',
                icon: <Clock size={20} color="#A67C52" />,
                onClick: () => redirect('list', 'moderator/queue'),
              },
              {
                label: 'Одобрено меток',
                value: stats?.places.approved ?? 0,
                hint: `+ ${stats?.places.systemCount ?? 4} системных точек`,
                color: '#2F8F6F',
                icon: <CheckCircle2 size={20} color="#2F8F6F" />,
                onClick: () => redirect('list', 'moderator/places'),
              },
              {
                label: 'Отклонено',
                value: stats?.places.rejected ?? 0,
                hint: `Всего пользовательских: ${stats?.places.total ?? 0}`,
                color: '#B54A35',
                icon: <XCircle size={20} color="#B54A35" />,
                onClick: () => redirect('list', 'moderator/places'),
              },
              {
                label: 'Пользователи',
                value: stats?.users.total ?? 0,
                hint: `Активных JWT-сессий: ${stats?.sessions.activeTotal ?? 0}`,
                color: '#031A29',
                icon: <Users size={20} color="#031A29" />,
                onClick:
                  me?.user.role === 'admin'
                    ? () => redirect('list', 'admin/users')
                    : undefined,
              },
            ].map((item) => (
              <Grid key={item.label} item xs={12} sm={6} lg={3}>
                <Card
                  onClick={item.onClick}
                  sx={{
                    height: '100%',
                    borderRadius: 4,
                    cursor: item.onClick ? 'pointer' : 'default',
                    transition: 'transform 160ms, border-color 160ms',
                    '&:hover': item.onClick
                      ? { transform: 'translateY(-2px)', borderColor: item.color }
                      : undefined,
                  }}
                >
                  <CardContent sx={{ p: 2.5 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="caption" color="text.secondary" fontWeight={700}>
                        {item.label}
                      </Typography>
                      {item.icon}
                    </Stack>
                    <Typography
                      variant="h4"
                      sx={{ mt: 1, color: '#031A29', fontFamily: '"JetBrains Mono", monospace' }}
                    >
                      {item.value}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {item.hint}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          <Grid container spacing={2.5}>
            {/* JWT + Cookie Security & Session Control */}
            <Grid item xs={12} md={6}>
              <Card sx={{ height: '100%', borderRadius: 4 }}>
                <CardContent sx={{ p: 2.5 }}>
                  <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 2 }}>
                    <ShieldCheck size={20} color="#2F8F6F" />
                    <Typography variant="h6">Безопасность JWT и куки</Typography>
                  </Stack>

                  <Stack spacing={1.25} sx={{ mb: 2.5 }}>
                    <Stack direction="row" justifyContent="space-between" spacing={1}>
                      <Typography variant="body2" color="text.secondary">
                        Схема авторизации
                      </Typography>
                      <Typography
                        variant="body2"
                        fontWeight={600}
                        sx={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '0.78rem' }}
                      >
                        Access + Refresh JWT
                      </Typography>
                    </Stack>
                    <Stack direction="row" justifyContent="space-between" spacing={1}>
                      <Typography variant="body2" color="text.secondary">
                        Хранение токенов
                      </Typography>
                      <Chip label="HttpOnly + SameSite=Lax + CSRF" size="small" color="secondary" variant="outlined" />
                    </Stack>
                    <Stack direction="row" justifyContent="space-between" spacing={1}>
                      <Typography variant="body2" color="text.secondary">
                        Access-токен истекает
                      </Typography>
                      <Typography
                        variant="body2"
                        fontWeight={600}
                        sx={{ fontFamily: '"JetBrains Mono", monospace' }}
                      >
                        {formatExpiry(me?.session?.accessExpiresAt)}
                      </Typography>
                    </Stack>
                    <Stack direction="row" justifyContent="space-between" spacing={1}>
                      <Typography variant="body2" color="text.secondary">
                        Ваших активных сессий
                      </Typography>
                      <Typography
                        variant="body2"
                        fontWeight={700}
                        sx={{ fontFamily: '"JetBrains Mono", monospace' }}
                      >
                        {me?.session?.activeSessions ?? stats?.sessions.myActive ?? 1}
                      </Typography>
                    </Stack>
                  </Stack>

                  <Divider sx={{ my: 2 }} />

                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
                    <Button
                      variant="outlined"
                      size="small"
                      disabled={rotating}
                      startIcon={<RefreshCw size={15} />}
                      onClick={handleRotateJwt}
                      sx={{ whiteSpace: 'nowrap' }}
                      fullWidth
                    >
                      {rotating ? 'Обновляем…' : 'Обновить JWT'}
                    </Button>
                    <Button
                      variant="outlined"
                      color="error"
                      size="small"
                      startIcon={<LogOut size={15} />}
                      onClick={handleLogoutAll}
                      sx={{ whiteSpace: 'nowrap' }}
                      fullWidth
                    >
                      Выйти везде
                    </Button>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>

            {/* Pending Moderation Feed */}
            <Grid item xs={12} md={6}>
              <Card sx={{ height: '100%', borderRadius: 4 }}>
                <CardContent sx={{ p: 2.5 }}>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    spacing={1}
                    sx={{ mb: 2 }}
                  >
                    <Stack direction="row" spacing={1.25} alignItems="center">
                      <MapPin size={20} color="#A67C52" />
                      <Typography variant="h6">Последние заявки на проверку</Typography>
                    </Stack>
                    <Button
                      size="small"
                      sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                      onClick={() => redirect('list', 'moderator/queue')}
                    >
                      Открыть очередь
                    </Button>
                  </Stack>

                  {!stats?.recentPending.length ? (
                    <Box
                      sx={{
                        p: 4,
                        textAlign: 'center',
                        borderRadius: 3,
                        bgcolor: '#F7F5F0',
                        border: '1px dashed #D9D6CE',
                      }}
                    >
                      <KeyRound size={26} color="#2F8F6F" style={{ marginBottom: 8 }} />
                      <Typography variant="subtitle2" fontWeight={700}>
                        Очередь модерации пуста
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Новые пользовательские метки с карты появятся здесь автоматически.
                      </Typography>
                    </Box>
                  ) : (
                    <Stack divider={<Divider flexItem />} spacing={1.25}>
                      {stats.recentPending.map((place) => (
                        <Stack
                          key={place.id}
                          direction={{ xs: 'column', sm: 'row' }}
                          justifyContent="space-between"
                          alignItems={{ xs: 'flex-start', sm: 'center' }}
                          spacing={1}
                          sx={{ py: 0.5 }}
                        >
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="subtitle2" fontWeight={700} noWrap>
                              {place.title}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {place.address} · {categoryNames[place.category] || place.category}
                            </Typography>
                          </Box>
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() => redirect('show', 'moderator/queue', place.id)}
                          >
                            Проверить
                          </Button>
                        </Stack>
                      ))}
                    </Stack>
                  )}
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </>
      )}
    </Box>
  );
}
