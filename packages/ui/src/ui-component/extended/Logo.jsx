import { Box, Typography } from '@mui/material'
import { useSelector } from 'react-redux'
import { APP_INFO } from '@/config/appInfo'

// ==============================|| LOGO ||============================== //

const Logo = () => {
    const customization = useSelector((state) => state.customization)

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', ml: 1.25 }}>
            <Typography
                variant='h4'
                sx={{
                    lineHeight: 1.1,
                    fontWeight: 700,
                    letterSpacing: 0.2,
                    color: customization.isDarkMode ? 'white' : 'text.primary'
                }}
            >
                {APP_INFO.editionName}
            </Typography>
            <Typography
                variant='caption'
                sx={{
                    lineHeight: 1.2,
                    color: customization.isDarkMode ? 'rgba(255,255,255,0.72)' : 'text.secondary'
                }}
            >
                by {APP_INFO.maintainer}
            </Typography>
        </Box>
    )
}

export default Logo
