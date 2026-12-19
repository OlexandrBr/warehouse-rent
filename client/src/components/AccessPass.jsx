import { QRCodeSVG } from 'qrcode.react';
import { Button, Card } from './ui.jsx';

// Картка-перепустка: ім'я, приміщення, дійсний до, QR з коду
export default function AccessPass({ pass, onClose }) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <Card className="w-full max-w-sm overflow-hidden" >
        <div onClick={e => e.stopPropagation()}>
          <div className="hazard h-2" />
          <div className="p-6 text-center">
            <p className="text-sm text-steel">Перепустка · договір №{pass.contract_id}</p>
            <h2 className="font-display text-xl font-bold mt-1">{pass.user_name}</h2>
            <p className="mt-1">{pass.unit_title}</p>

            <div className="my-5 inline-block bg-white p-3 rounded-md">
              <QRCodeSVG value={pass.code} size={180} />
            </div>

            <p className="font-mono text-sm">{pass.code}</p>
            <p className="text-sm text-steel mt-1">
              Дійсний до: {new Date(pass.end_date).toLocaleDateString('uk-UA')}
            </p>

            <Button className="mt-5 w-full" onClick={onClose}>Закрити</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}