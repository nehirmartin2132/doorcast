import VisibilityIcon from '@mui/icons-material/VisibilityOutlined'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOffOutlined'
import { IconButton, InputAdornment, TextField, type TextFieldProps } from '@mui/material'
import { useState } from 'react'

// Göster / gizle düğmeli şifre alanı (giriş, kurulum ve şifre değiştirmede ortak)
export function SifreAlani(props: Omit<TextFieldProps, 'type' | 'variant'>) {
  const [gorunur, setGorunur] = useState(false)
  return (
    <TextField
      fullWidth
      {...props}
      type={gorunur ? 'text' : 'password'}
      slotProps={{
        ...props.slotProps,
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                edge="end"
                aria-label={gorunur ? 'Şifreyi gizle' : 'Şifreyi göster'}
                onClick={() => setGorunur((g) => !g)}
                onMouseDown={(e) => e.preventDefault()}
              >
                {gorunur ? <VisibilityOffIcon /> : <VisibilityIcon />}
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  )
}
