import { useState } from 'react';
import { useLogin, useNotify } from 'react-admin';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';

export function AdminLoginPage() {
  const login = useLogin();
  const notify = useNotify();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login({ username: email.trim(), password });
    } catch (err) {
      const msg = (err as Error)?.message || 'Ошибка входа';
      setError(msg);
      notify(msg, { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: { xs: 2, sm: 3 },
        background:
          'radial-gradient(circle at 18% 20%, rgba(47, 143, 111, 0.14), transparent 46%), radial-gradient(circle at 84% 80%, rgba(166, 124, 82, 0.14), transparent 48%), #F7F5F0',
      }}
    >
      <Paper
        elevation={1}
        sx={{
          width: '100%',
          maxWidth: 440,
          borderRadius: 5,
          p: { xs: 3, sm: 4 },
          border: '1px solid #DFDBD0',
          boxShadow: '0 24px 60px -22px rgba(3, 26, 41, 0.24)',
        }}
      >
        <Stack spacing={2.5}>
          <Stack direction="row" spacing={2} alignItems="center">
            <Box
              sx={{
                width: 54,
                height: 54,
                borderRadius: 3.5,
                bgcolor: '#FFFCF5',
                border: '1px solid #E4E0D6',
                display: 'grid',
                placeItems: 'center',
                p: 0.75,
                flexShrink: 0,
              }}
            >
              <img
                src="/images/logo.webp"
                alt="Культурный Челябинск"
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </Box>
            <Box>
              <Typography
                variant="caption"
                sx={{
                  fontFamily: '"JetBrains Mono", monospace',
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: '#2F8F6F',
                  fontWeight: 600,
                }}
              >
                Панель управления · 2027
              </Typography>
              <Typography variant="h5" sx={{ color: '#031A29', lineHeight: 1.15 }}>
                Культурный Челябинск
              </Typography>
            </Box>
          </Stack>

          <Typography variant="body2" color="text.secondary">
            Авторизуйтесь с правами администратора или модератора для работы с очередью меток и пользователями.
          </Typography>

          {error && (
            <Alert severity="error" sx={{ borderRadius: 3 }}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit}>
            <Stack spacing={2}>
              <TextField
                label="Email"
                type="email"
                required
                fullWidth
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Mail size={17} color="#50606C" />
                    </InputAdornment>
                  ),
                }}
              />

              <TextField
                label="Пароль"
                type={showPassword ? 'text' : 'password'}
                required
                fullWidth
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Lock size={17} color="#50606C" />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        edge="end"
                        size="small"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                      >
                        {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />

              <Button
                type="submit"
                variant="contained"
                size="large"
                fullWidth
                disabled={loading}
                sx={{
                  py: 1.4,
                  bgcolor: '#031A29',
                  '&:hover': { bgcolor: '#0E2D42' },
                }}
              >
                {loading ? (
                  <CircularProgress size={20} color="inherit" />
                ) : (
                  'Войти в панель'
                )}
              </Button>
            </Stack>
          </Box>

          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            sx={{
              p: 1.5,
              borderRadius: 3,
              bgcolor: '#F3EFE6',
              border: '1px solid #E4E0D6',
            }}
          >
            <ShieldCheck size={16} color="#2F8F6F" style={{ flexShrink: 0 }} />
            <Typography
              variant="caption"
              sx={{
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: '0.7rem',
                color: '#50606C',
              }}
            >
              Access JWT (15м) + Refresh JWT (14д) · HttpOnly Cookie + CSRF
            </Typography>
          </Stack>

          <Button
            component="a"
            href="/"
            variant="text"
            startIcon={<ArrowLeft size={15} />}
            sx={{ color: '#50606C', alignSelf: 'center' }}
          >
            Вернуться на карту портала
          </Button>
        </Stack>
      </Paper>
    </Box>
  );
}
