import { createPortal } from 'react-dom'
import { useState, useEffect } from 'react'
import PropTypes from 'prop-types'
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Table, TableBody, TableCell, TableContainer, TableRow } from '@mui/material'
import axios from 'axios'
import { baseURL } from '@/store/constant'
import { APP_INFO } from '@/config/appInfo'

const AboutDialog = ({ show, onCancel }) => {
    const portalElement = document.getElementById('portal')

    const [data, setData] = useState({})
    const [copied, setCopied] = useState(false)

    useEffect(() => {
        if (show) {
            const currentVersionReq = axios.get(`${baseURL}/api/v1/version`, {
                withCredentials: true,
                headers: { 'Content-type': 'application/json', 'x-request-from': 'internal' }
            })

            currentVersionReq
                .then((currentVersionData) => {
                    setData({
                        currentVersion: currentVersionData.data.version,
                        edition: APP_INFO.editionLabel,
                        maintainer: APP_INFO.maintainer,
                        description: APP_INFO.description,
                        origin: window.location.origin
                    })
                })
                .catch((error) => {
                    console.error('Error fetching data:', error)
                })
        }

        setCopied(false)

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [show])

    const copyInstanceInfo = async () => {
        const copyText = [
            `Edition: ${data.edition || APP_INFO.editionLabel}`,
            `Version: ${data.currentVersion || 'unknown'}`,
            `Maintainer: ${data.maintainer || APP_INFO.maintainer}`,
            `Origin: ${data.origin || window.location.origin}`
        ].join('\n')

        try {
            await navigator.clipboard.writeText(copyText)
            setCopied(true)
        } catch (error) {
            console.error('Error copying instance info:', error)
            setCopied(false)
        }
    }

    const component = show ? (
        <Dialog
            onClose={onCancel}
            open={show}
            fullWidth
            maxWidth='sm'
            aria-labelledby='alert-dialog-title'
            aria-describedby='alert-dialog-description'
        >
            <DialogTitle sx={{ fontSize: '1rem' }} id='alert-dialog-title'>
                Getit 实例信息
            </DialogTitle>
            <DialogContent>
                {data && (
                    <TableContainer component={Paper}>
                        <Table aria-label='simple table'>
                            <TableBody>
                                <TableRow>
                                    <TableCell sx={{ width: 140 }}>版本名称</TableCell>
                                    <TableCell>{data.edition}</TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell>当前版本</TableCell>
                                    <TableCell>{data.currentVersion}</TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell>维护标识</TableCell>
                                    <TableCell>{data.maintainer}</TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell>实例地址</TableCell>
                                    <TableCell>{data.origin}</TableCell>
                                </TableRow>
                                <TableRow sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                                    <TableCell>说明</TableCell>
                                    <TableCell>{data.description}</TableCell>
                                </TableRow>
                            </TableBody>
                        </Table>
                    </TableContainer>
                )}
            </DialogContent>
            <DialogActions>
                <Button onClick={copyInstanceInfo}>{copied ? '已复制' : '复制审阅信息'}</Button>
                <Button variant='contained' onClick={onCancel}>
                    关闭
                </Button>
            </DialogActions>
        </Dialog>
    ) : null

    return createPortal(component, portalElement)
}

AboutDialog.propTypes = {
    show: PropTypes.bool,
    onCancel: PropTypes.func
}

export default AboutDialog
