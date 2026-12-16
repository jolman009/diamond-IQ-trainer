import React from 'react';
import { Dialog, DialogActions, DialogContent, Button } from '@mui/material';
import { ParentAccessCard } from './ParentAccessCard';

/** The "Share with a parent" card, opened from the account area. */
export const ParentAccessDialog: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => (
  <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
    <DialogContent sx={{ p: 1 }}>{open && <ParentAccessCard inDialog />}</DialogContent>
    <DialogActions>
      <Button onClick={onClose}>Close</Button>
    </DialogActions>
  </Dialog>
);
