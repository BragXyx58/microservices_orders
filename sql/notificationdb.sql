USE NotificationDb;
GO

IF OBJECT_ID('dbo.notifications', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.notifications (
        id INT IDENTITY(1,1) PRIMARY KEY,
        order_id INT NOT NULL,
        message_type VARCHAR(50) NOT NULL,
        message_text VARCHAR(500) NOT NULL,
        created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END
GO