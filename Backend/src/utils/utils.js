function generateOTP() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

function getOTPHtml(otp) {
    return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>OTP Verification</title>
        <style>
            body {
                font-family: Arial, sans-serif;
                background-color: #f4f4f4;
                display: flex;
                justify-content: center;
                align-items: center;
            }
            .container {
                background-color: #fff;
                padding: 20px;
                box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
                text-align: center;
            }
            h1 {
                color: #333;
            }
            p {
                color: #555;
            }
            span {
                font-weight: bold;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <h1>OTP Verification</h1>
            <p>Your OTP is: <span>${otp}</span></p>
            <p>Please use this OTP to complete your verification process. This OTP is valid for a limited time.</p>
        </div>
    </body>
    </html>
`
}

module.exports = {
    generateOTP,
    getOTPHtml
}